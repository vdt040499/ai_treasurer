# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

APPFUND: a team fund tracker (income, expenses, member debts, monthly contributions). FastAPI backend, React 19 + Vite + TypeScript frontend, Supabase Postgres, Gemini for reading bill/transfer photos, PayOS for payment links. The UI is in English, except dish names; AI prompts, backend error messages and the hidden features are in Vietnamese.

## Commands

Backend (run from `backend/`, needs Python 3.12+; macOS system `python3` is too old):

```bash
python3.12 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload   # Swagger at /docs
```

Frontend (run from `frontend/`):

```bash
npm install
npm run dev       # port 3000
npm run build
npm run typecheck
```

Backend tests (from `backend/`, after `pip install -r requirements-dev.txt`):

```bash
pytest                                   # pure fee/debt/payment rules, no database
pytest tests/test_payments.py -k debts   # a subset
TEST_DATABASE_URL=postgresql://postgres:test@127.0.0.1:55432/postgres pytest   # adds the SQL function tests
```

The SQL tests need a throwaway local Postgres 17 and wipe its `public` schema. The frontend has no tests, and neither half has a linter.

## Architecture

- **All DB access goes through the backend.** RLS is enabled on every table with no policies, so only the secret/service key works; the frontend never talks to Supabase directly.
- **Backend layering:** `routers/` → `services/` (each extends `BaseService`, a thin CRUD wrapper over one table) → a shared sync Supabase client in `core/database.py`. Every `.execute()` is an HTTP round trip (~80-150 ms), so the number of calls matters far more than SQL cost.
- **Never call Supabase directly inside `async def`:** the client blocks and would freeze every other request. Use a plain `def` handler, or `run_in_threadpool`.
- **Dashboard:** `GET /api/dashboard` makes one call to the Postgres function `get_dashboard`, which returns raw rows. All fee and debt rules are pure functions in `app/domain/`; do not move them into SQL.
- **Money model:** a `transactions` row is the raw cash movement. For member income it is split into `transaction_entries` by `type`: `FUND` (fee for one `period_month`), `DEBT` (pays a `debts` row), `EXEMPT` (month waived). Income with no `user_id` is a bonus/sponsorship.
  - Fund income = sum of `FUND` entries + completed bonus transactions, not the sum of `INCOME` transactions.
  - `period_month` is `YYYY-MM` text.
- **Fees:** `MONTHLY_FEE` in `app/constants.py` is only the fallback; `member_fee_schedules` overrides it per member and month range. A month stays owed until it is paid or exempted, also after New Year. `first_due_month` in `app/domain/fees.py` decides where a member's obligation starts; the dashboard and `allocate_payment` both use it, so the amount shown is the amount a payment clears.
- **PayOS flow** (`routers/payment_router.py`): `create-link` inserts a `PENDING` transaction keyed by `order_code`; the webhook calls `payment_service.settle_order`, which splits the amount with `allocate_payment` (overdue months, then debts oldest first and only in full, then one month ahead) and saves it through the Postgres function `apply_payment`. That function is atomic and idempotent, because PayOS retries webhooks.
- **PT409** from `apply_payment` means the member's data changed after it was read; `settle_order` re-reads and retries.
- **Frontend:** `hooks/useDashboard.ts` loads the page data of the current year. It shows the copy in `localStorage` first (the backend host sleeps when idle), then live data, and polls every 60 s. `isFresh` is false while showing the saved copy, and paying is disabled until it is true. If the response shape changes, bump the version in `cacheKey`. Source lives directly in `frontend/` (no `src/`), and `@/` maps to that folder.
- **Pages:** four pages in `components/pages/`, chosen by the URL hash (`hooks/useView.ts`). `App.tsx` derives what they show from the dashboard response.
- **Past years:** `#overview/2026`, `#members/2026` and `#transactions/2026` open an earlier year; `YearSwitch` appears once `stats.first_year` is before the current year. Only the chart and the transactions load that year (`hooks/usePastYear.ts`). Members does not: the current response already covers the months of all years. Balance, debts, paying and dishes are always about today.
- **Monthly balance chart:** `utils/monthFlow.ts` works backwards from `stats.closing_balance`: the balance shown, or for a past year the balance at the end of it. It needs `entries` on each transaction (from `get_dashboard`) to leave debt repayments out; without them the charts are not shown.
- **Dishes:** `data/dishes.ts` maps the spellings in the expense list to drawings in `public/dishes/<id>.svg`. To add a dish, add the SVG (200x200) and a catalogue line. Unknown dishes get `plate.svg`. Counts and suggestions use `dish_orders` (expenses of all years), while `transactions` only covers the requested year.
- **Hidden features:** bill scanning and the duck race are switched off in `config/features.ts`, not removed. While bill scanning is off, the web app has no way to record an expense.

## Gotchas

- User id `9` is the admin and never owes anything (`ADMIN_USER_ID` in `app/constants.py`).
- The frontend reads its API base from `API_URL` in `frontend/.env` through `define` in `vite.config.ts`. Anything added to `define` is shipped to browsers.
- Wrap Cloudinary images in `resizeImage()`; some originals are several MB.
- SQL in `backend/sql/` is applied to Supabase by hand; there is no migration tool. Apply SQL before deploying backend code that needs it.
