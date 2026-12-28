import React, { memo, useRef, useState } from 'react';
import { useLeavingItems } from '../hooks/useLeavingItems';
import { formatCurrency } from '../utils/currency';
import { Debtor, describeDebt } from '../utils/debts';
import { getCurrentMonth, getCurrentYear, MONTH_NAMES } from '../utils/time';
import Avatar from './Avatar';
import Confetti from './Confetti';
import PayButton, { Payments } from './PayButton';

const VISIBLE_ROWS = 4;

interface DebtCardProps {
  debtors: Debtor[];
  memberCount: number;
  payments: Payments;
}

// Written as CSS variables, so moving the pointer never renders React
const tilt = (event: React.PointerEvent<HTMLElement>) => {
  if (event.pointerType !== 'mouse') return;
  const card = event.currentTarget;
  const { left, top, width, height } = card.getBoundingClientRect();
  card.style.setProperty('--ry', `${(((event.clientX - left) / width - 0.5) * 7).toFixed(2)}deg`);
  card.style.setProperty('--rx', `${((0.5 - (event.clientY - top) / height) * 6).toFixed(2)}deg`);
};

const resetTilt = (event: React.PointerEvent<HTMLElement>) => {
  event.currentTarget.style.setProperty('--rx', '0deg');
  event.currentTarget.style.setProperty('--ry', '0deg');
};

const DebtCard: React.FC<DebtCardProps> = ({ debtors, memberCount, payments }) => {
  const [showsAll, setShowsAll] = useState(false);
  const rows = useLeavingItems(debtors);
  const hadDebtors = useRef(debtors.length > 0);

  const total = debtors.reduce((sum, { totalDebt }) => sum + totalDebt, 0);
  const paidCount = memberCount - debtors.length;
  const paidText = `${paidCount} of ${memberCount} members have paid everything`;
  const visibleRows = showsAll ? rows : rows.slice(0, VISIBLE_ROWS);
  const hiddenCount = rows.length - visibleRows.length;

  return (
    <section className="rise flex-[1_1_440px] min-w-0 [perspective:1200px]">
      <div className="card tilt relative px-[26px] pt-[26px] pb-3.5 max-[480px]:px-[18px]" onPointerMove={tilt} onPointerLeave={resetTilt}>
        <div className="flex justify-between items-baseline gap-3">
          <h2 className="text-[17px] font-semibold">Not paid yet</h2>
          <span className="text-sm text-sub">{MONTH_NAMES[getCurrentMonth() - 1]} {getCurrentYear()}</span>
        </div>
        <div className="overflow-hidden">
          <div key={total} className="swap mt-0.5 text-[44px] font-semibold tracking-[-0.045em] leading-tight tabular-nums">
            {formatCurrency(total).slice(0, -1)}<span className="font-medium text-brand">đ</span>
          </div>
        </div>
        <div role="img" aria-label={paidText} className="relative h-2.5 mt-3 rounded-full bg-[#E9EBF5] overflow-hidden">
          <span
            className="meter silk-fill absolute inset-0 rounded-full"
            style={{ transform: `scaleX(${memberCount ? paidCount / memberCount : 0})` }}
          />
        </div>
        <p className="mt-2 mb-3 text-sm text-sub">{paidText}</p>

        {visibleRows.map(({ item: debtor, isLeaving }) => (
          <div key={debtor.id} className={`fold ${isLeaving ? 'fold-closed' : ''}`}>
            <div className="overflow-hidden min-h-0">
              <div className="flex items-center gap-3 py-[11px] border-t border-line">
                <Avatar id={debtor.id} name={debtor.name} photo={debtor.avatar} size={38} />
                <div className="flex-1 min-w-0 leading-[1.4]">
                  <div className="font-semibold truncate">{debtor.name}</div>
                  <div className="text-sm text-sub line-clamp-2 max-[480px]:line-clamp-3" title={describeDebt(debtor)}>{describeDebt(debtor)}</div>
                </div>
                <PayButton debtor={debtor} payments={payments} isPaid={isLeaving} />
              </div>
            </div>
          </div>
        ))}
        {hiddenCount > 0 && (
          <button
            type="button" onClick={() => setShowsAll(true)}
            className="w-full h-11 border-t border-line text-[15px] font-semibold text-brand hover:underline underline-offset-4"
          >
            Show {hiddenCount} more
          </button>
        )}
        {rows.length === 0 && (
          <div className="swap relative py-8 border-t border-line text-center">
            {hadDebtors.current && <Confetti />}
            <p className="text-xl font-semibold">Everyone has paid</p>
            <p className="text-sub">Thanks, team!</p>
          </div>
        )}
      </div>
    </section>
  );
};

export default memo(DebtCard);
