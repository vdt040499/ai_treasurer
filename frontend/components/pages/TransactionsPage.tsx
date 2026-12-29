import React, { useMemo, useState } from 'react';
import { Member, Transaction } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { MonthFlow } from '../../utils/monthFlow';
import { getMonthIndex, MONTH_NAMES } from '../../utils/time';
import { TransactionItem, TransactionKind } from '../../utils/transactions';
import FlowBars from '../FlowBars';
import PageTitle from '../PageTitle';
import TransactionRow from '../TransactionRow';
import YearSwitch, { Years } from '../YearSwitch';

const FILTERS: { label: string; kind: TransactionKind | null }[] = [
  { label: 'All', kind: null },
  { label: 'Fund', kind: 'fund' },
  { label: 'Spending', kind: 'spending' },
  { label: 'Sponsors', kind: 'sponsor' },
];

const FIRST_MONTHS = 2;

/** "An sent 700,000đ in 2026: 600,000đ to the fund, 100,000đ for debts." */
const describeMemberTotals = (name: string, period: string, transactions: Transaction[]) => {
  const sum = (type: string) => transactions
    .flatMap(({ entries = [] }) => entries)
    .reduce((total, entry) => total + (entry.type === type ? entry.amount : 0), 0);
  const sent = transactions.reduce((total, { amount }) => total + amount, 0);
  const debts = sum('DEBT');
  const text = `${name} sent ${formatCurrency(sent)} ${period}`;
  return debts > 0 ? `${text}: ${formatCurrency(sum('FUND'))} to the fund and ${formatCurrency(debts)} for debts.` : `${text}.`;
};

interface TransactionsPageProps {
  years: Years;
  /** Transactions, items and flows are of the selected year. */
  transactions: Transaction[];
  items: TransactionItem[];
  flows: MonthFlow[] | null;
  /** Shown instead of the list while the year is loading. */
  pendingText: string | null;
  members: Member[];
  photos: Map<string, string | null>;
}

const TransactionsPage: React.FC<TransactionsPageProps> = ({
  years, transactions, items, flows, pendingText, members, photos,
}) => {
  const [filter, setFilter] = useState(0);
  const [memberId, setMemberId] = useState('');
  const [visibleMonths, setVisibleMonths] = useState(FIRST_MONTHS);

  /** Matching items by month, newest month first. */
  const groups = useMemo(() => {
    const { kind } = FILTERS[filter];
    const byMonth = new Map<number, TransactionItem[]>();
    for (const item of items) {
      if ((kind && item.kind !== kind) || (memberId && item.userId !== memberId)) continue;
      const month = getMonthIndex(item.date);
      byMonth.set(month, [...(byMonth.get(month) ?? []), item]);
    }
    return [...byMonth].sort((a, b) => b[0] - a[0]);
  }, [items, filter, memberId]);

  const period = years.isPast ? `in ${years.selected}` : 'this year';
  const member = members.find(({ id }) => id === memberId);
  const memberSummary = useMemo(
    () => member && describeMemberTotals(member.name, period, transactions.filter(t => String(t.user_id) === member.id)),
    [member, period, transactions]
  );
  const nextGroup = groups[visibleMonths];

  const showFirstMonths = () => setVisibleMonths(FIRST_MONTHS);

  return (
    <>
      <div className="rise flex flex-wrap justify-between items-center gap-x-8 gap-y-4 pt-[58px] pb-[30px]">
        <PageTitle>Transactions</PageTitle>
        <YearSwitch view="transactions" years={years} label="Year" />
      </div>
      <div className="flex flex-wrap items-start gap-x-12 gap-y-[34px] pb-16">
        <section className="flex-[999_1_540px] min-w-0">
          <div className="flex flex-wrap justify-between items-center gap-x-5 gap-y-3 mb-[26px]">
            <div role="group" aria-label="Show" className="relative grid grid-cols-4 flex-[0_1_416px] min-w-[min(300px,100%)] p-1 rounded-[26px] bg-mist">
              <span aria-hidden="true" className="absolute inset-1 pointer-events-none">
                <span className="knob block w-1/4 h-full rounded-[22px] bg-ink" style={{ transform: `translateX(${filter * 100}%)` }} />
              </span>
              {FILTERS.map(({ label }, i) => (
                <button
                  key={label} type="button" aria-pressed={filter === i}
                  onClick={() => { setFilter(i); showFirstMonths(); }}
                  className={`relative h-11 text-[15px] max-[380px]:text-sm font-semibold transition-colors duration-300 ${filter === i ? 'text-white' : 'text-sub'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2.5 text-[15px] text-sub">
              Member
              <select
                value={memberId} onChange={event => { setMemberId(event.target.value); showFirstMonths(); }}
                className="h-11 w-[180px] px-3 border border-[#C9CEE2] rounded-xl bg-white text-ink"
              >
                <option value="">Everyone</option>
                {members.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
          </div>

          {memberSummary && !pendingText && <p key={`${memberId}-${years.selected}`} className="swap mb-7 text-[17px] text-balance">{memberSummary}</p>}

          {groups.slice(0, visibleMonths).map(([month, rows]) => (
            <div key={`${years.selected}-${filter}-${memberId}-${month}`} className="swap mb-[34px]">
              <div className="flex justify-between items-baseline pb-2.5">
                <h2 className="text-[22px] font-semibold tracking-[-0.02em]">{MONTH_NAMES[month]}</h2>
                <span className="text-sm text-sub">{rows.length} {rows.length === 1 ? 'transaction' : 'transactions'}</span>
              </div>
              <ul>
                {rows.map(item => <TransactionRow key={item.id} item={item} photo={photos.get(item.userId ?? '')} />)}
              </ul>
            </div>
          ))}
          {groups.length === 0 && (
            <p role="status" className="py-7 border-t border-line text-sub">
              {pendingText ?? (items.length === 0 ? `No transactions ${years.isPast ? '' : 'yet '}${period}.` : 'No transactions match. Try another type or member.')}
            </p>
          )}
          {nextGroup && (
            <button type="button" onClick={() => setVisibleMonths(visibleMonths + 1)} className="pill pill-light bg-mist">
              Show {MONTH_NAMES[nextGroup[0]]}
            </button>
          )}
        </section>
        {flows && (
          <aside className="card rise flex-[1_1_380px] min-w-0 p-[26px] sticky top-6 max-[1090px]:static max-[1090px]:-order-1">
            <FlowBars key={years.selected} flows={flows} />
          </aside>
        )}
      </div>
    </>
  );
};

export default TransactionsPage;
