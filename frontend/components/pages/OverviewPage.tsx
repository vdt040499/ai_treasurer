import React from 'react';
import { Suggestion } from '../../data/dishes';
import { DashboardStats, Member } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { Debtor } from '../../utils/debts';
import { MonthFlow } from '../../utils/monthFlow';
import { TransactionItem } from '../../utils/transactions';
import BalanceChart from '../BalanceChart';
import DebtCard from '../DebtCard';
import { Payments } from '../PayButton';
import RollingAmount from '../RollingAmount';
import SuggestionCard from '../SuggestionCard';
import TransactionRow from '../TransactionRow';

const RECENT_COUNT = 5;

interface OverviewPageProps {
  stats: DashboardStats;
  flows: MonthFlow[] | null;
  members: Member[];
  debtors: Debtor[];
  payments: Payments;
  items: TransactionItem[];
  photos: Map<string, string | null>;
  suggestions: Suggestion[];
  onOpenDish: (dishId: string) => void;
}

const OverviewPage: React.FC<OverviewPageProps> = ({
  stats, flows, members, debtors, payments, items, photos, suggestions, onOpenDish,
}) => (
  <>
    <div className="flex flex-wrap items-start gap-x-12 gap-y-9 pt-[58px]">
      <section className="flex-[999_1_540px] min-w-0">
        <h1 className="text-[17px] font-semibold text-sub">Fund balance</h1>
        <div className="mt-0.5 -ml-1 text-[88px] max-[860px]:text-[clamp(46px,15.2vw,88px)] font-semibold tracking-[-0.055em]">
          <RollingAmount value={stats.balance} />
        </div>
        <div className="flex flex-wrap gap-x-[30px] gap-y-1.5 mt-3 text-sub tabular-nums">
          <span>Total in <b className="font-semibold text-ink">{formatCurrency(stats.total_income)}</b></span>
          <span>Total out <b className="font-semibold text-ink">{formatCurrency(stats.total_expense)}</b></span>
        </div>
        {flows && <BalanceChart flows={flows} />}
      </section>
      <DebtCard debtors={debtors} memberCount={members.length} payments={payments} />
    </div>

    <div className="flex flex-wrap gap-x-12 gap-y-7 pt-14 pb-16">
      <section className="flex-[999_1_540px] min-w-0">
        <div className="flex justify-between items-center mb-1.5">
          <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Recent transactions</h2>
          <a href="#transactions" className="grid place-items-center h-11 text-[15px] font-semibold text-brand hover:underline underline-offset-4">
            See all
          </a>
        </div>
        {items.length > 0 ? (
          <ul key={items[0].id} className="swap">
            {items.slice(0, RECENT_COUNT).map(item => (
              <TransactionRow key={item.id} item={item} photo={photos.get(item.userId ?? '')} />
            ))}
          </ul>
        ) : (
          <p className="py-7 border-t border-line text-sub">No transactions yet this year.</p>
        )}
      </section>
      <SuggestionCard suggestions={suggestions} onOpen={onOpenDish} />
    </div>
  </>
);

export default OverviewPage;
