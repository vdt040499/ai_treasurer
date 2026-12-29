-- Loads the dashboard in one round trip and records payments atomically.
-- Additive only: existing rows are not changed. Safe to run more than once.

begin;

-- Foreign keys had no covering index.
create index if not exists idx_transactions_user_id on public.transactions (user_id);
create index if not exists idx_transaction_entries_transaction_id on public.transaction_entries (transaction_id);
create index if not exists idx_transaction_entries_debt_id on public.transaction_entries (debt_id);
create index if not exists idx_transaction_entries_user_month on public.transaction_entries (user_id, period_month);
create index if not exists idx_debts_user_id on public.debts (user_id);

-- The payment webhook looks transactions up by order_code, so it must identify exactly one.
create unique index if not exists uq_transactions_order_code
  on public.transactions (order_code) where order_code is not null;

-- Raw data for the dashboard. Fee and debt rules live in backend/app/domain.
create or replace function public.get_dashboard(p_year integer)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with fund_income as (
    select coalesce(sum(amount), 0) as total
    from public.transaction_entries
    where type = 'FUND'
  ),
  bonus_income as (
    select coalesce(sum(amount), 0) as total
    from public.transactions
    where type = 'INCOME' and user_id is null and status = 'COMPLETED' and amount > 0
  ),
  expense as (
    select coalesce(sum(amount), 0) as total
    from public.transactions
    where type = 'EXPENSE' and amount > 0
  ),
  -- What the balance changed after p_year. Paying back a debt does not count as fund income.
  later as (
    select coalesce(sum(case
      when t.type = 'EXPENSE' then -t.amount
      when t.user_id is null then t.amount
      else (
        select coalesce(sum(e.amount), 0)
        from public.transaction_entries e
        where e.transaction_id = t.id and e.type = 'FUND'
      )
    end), 0) as total
    from public.transactions t
    where t.status = 'COMPLETED' and t.amount > 0 and t.transaction_date >= make_date(p_year + 1, 1, 1)
  )
  select jsonb_build_object(
    'stats', (
      select jsonb_build_object(
        'total_income', f.total + b.total,
        'total_expense', e.total,
        'balance', f.total + b.total - e.total,
        -- Balance at the end of p_year, or the current one if that year is not over
        'closing_balance', f.total + b.total - e.total - l.total,
        'first_year', (
          select extract(year from min(transaction_date))::integer
          from public.transactions
          where status = 'COMPLETED' and amount > 0
        )
      )
      from fund_income f, bonus_income b, expense e, later l
    ),
    'users', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'avatar', avatar, 'created_at', created_at
      ) order by id), '[]')
      from public.users
      where active
    ),
    'entries', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'user_id', user_id, 'type', type, 'amount', amount, 'period_month', period_month
      )), '[]')
      from public.transaction_entries
      where type in ('FUND', 'EXEMPT')
        -- Earlier years too: a month stays owed until it is paid
        and period_month <= p_year || '-12'
    ),
    'fee_schedules', (
      select coalesce(jsonb_agg(to_jsonb(s) - 'note'), '[]')
      from public.member_fee_schedules s
    ),
    'unpaid_debts', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'user_id', user_id, 'amount', amount, 'description', description
      ) order by created_at, id), '[]')
      from public.debts
      where not is_fully_paid and user_id is not null
    ),
    'paid_debts', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', d.id, 'amount', d.amount, 'description', d.description, 'created_at', d.created_at,
        'user', case when u.id is not null then jsonb_build_object('id', u.id, 'name', u.name) end
      ) order by d.created_at desc, d.id desc), '[]')
      from public.debts d
      left join public.users u on u.id = d.user_id
      where d.is_fully_paid
    ),
    'transactions', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id, 'type', t.type, 'amount', t.amount, 'user_id', t.user_id,
        'description', t.description, 'transaction_date', t.transaction_date, 'created_at', t.created_at,
        'food_name', t.food_name, 'restaurant_name', t.restaurant_name,
        'source_url', t.source_url, 'image_url', t.image_url,
        'user', case when u.id is not null then jsonb_build_object('id', u.id, 'name', u.name) end,
        -- What a member's transfer paid for. Only FUND entries count as fund income.
        'entries', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'type', e.type, 'amount', e.amount, 'period_month', e.period_month, 'description', d.description
          ) order by e.id), '[]')
          from public.transaction_entries e
          left join public.debts d on d.id = e.debt_id
          where e.transaction_id = t.id and e.type in ('FUND', 'DEBT')
        )
      ) order by t.transaction_date desc, t.id desc), '[]')
      from public.transactions t
      left join public.users u on u.id = t.user_id
      where t.status = 'COMPLETED'
        and t.amount > 0
        and t.transaction_date >= make_date(p_year, 1, 1)
        and t.transaction_date < make_date(p_year + 1, 1, 1)
    ),
    -- All years: the dish list and its suggestions do not start over at New Year
    'dish_orders', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'description', description, 'food_name', food_name, 'restaurant_name', restaurant_name,
        'source_url', source_url, 'transaction_date', transaction_date
      ) order by transaction_date desc, id desc), '[]')
      from public.transactions
      where type = 'EXPENSE' and status = 'COMPLETED' and amount > 0
    )
  );
$$;

-- Completes a pending payment and records its entries, all or nothing.
-- Calling it again for the same order is a no-op, so webhook retries cannot double-count money.
-- Raises PT409 (HTTP 409) if the member's fund or debts changed since p_entries was computed.
create or replace function public.apply_payment(p_order_code bigint, p_entries jsonb, p_paid_date date)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_tx public.transactions;
  v_debt_count integer;
  v_updated_count integer;
begin
  select * into v_tx from public.transactions where order_code = p_order_code for update;
  if not found then
    raise exception 'No transaction for order %', p_order_code using errcode = 'PT404';
  end if;

  if v_tx.status = 'COMPLETED' then
    return jsonb_build_object('transaction_id', v_tx.id, 'already_processed', true);
  end if;

  -- One payment at a time per member.
  perform 1 from public.users where id = v_tx.user_id for update;

  if (select coalesce(sum(e.amount), 0) from jsonb_to_recordset(p_entries) as e(amount numeric)) > v_tx.amount then
    raise exception 'Entries exceed the amount of order %', p_order_code using errcode = 'PT400';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_entries) as e(type text, period_month text)
    join public.transaction_entries existing
      on existing.user_id = v_tx.user_id
      and existing.period_month = e.period_month
      and existing.type in ('FUND', 'EXEMPT')
    where e.type = 'FUND'
  ) then
    raise exception 'A month in order % is already covered', p_order_code using errcode = 'PT409';
  end if;

  select count(*) into v_debt_count
  from jsonb_to_recordset(p_entries) as e(debt_id bigint)
  where e.debt_id is not null;

  update public.debts d
  set is_fully_paid = true
  from jsonb_to_recordset(p_entries) as e(debt_id bigint, amount numeric)
  where d.id = e.debt_id and d.user_id = v_tx.user_id and d.amount = e.amount and not d.is_fully_paid;
  get diagnostics v_updated_count = row_count;

  if v_updated_count <> v_debt_count then
    raise exception 'A debt in order % has changed', p_order_code using errcode = 'PT409';
  end if;

  insert into public.transaction_entries (transaction_id, user_id, type, amount, period_month, debt_id)
  select v_tx.id, v_tx.user_id, e.type, e.amount, e.period_month, e.debt_id
  from jsonb_to_recordset(p_entries) as e(type text, amount numeric, period_month text, debt_id bigint);

  update public.transactions
  set status = 'COMPLETED', transaction_date = p_paid_date
  where id = v_tx.id;

  return jsonb_build_object('transaction_id', v_tx.id, 'already_processed', false);
end;
$$;

-- Supabase lets anon and authenticated call new functions by default. Only the backend may.
revoke all on function public.get_dashboard(integer) from public, anon, authenticated;
revoke all on function public.apply_payment(bigint, jsonb, date) from public, anon, authenticated;
grant execute on function public.get_dashboard(integer) to service_role;
grant execute on function public.apply_payment(bigint, jsonb, date) to service_role;

commit;
