import React, { memo, useState } from 'react';
import { formatCurrency } from '../utils/currency';
import { MonthFlow } from '../utils/monthFlow';
import { MONTH_NAMES } from '../utils/time';

const Figure: React.FC<{ label: string; color: string; value: number }> = ({ label, color, value }) => (
  <div>
    <div className="flex items-center gap-2 text-sm text-sub">
      <span aria-hidden="true" className="w-2.5 h-2.5 rounded-[3px]" style={{ background: color }} />
      {label}
    </div>
    <div className="text-xl font-semibold tracking-[-0.02em] tabular-nums">{formatCurrency(value)}</div>
  </div>
);

/** Money in (up) and out (down) per month. Both sides share one scale. */
const FlowBars: React.FC<{ flows: MonthFlow[] }> = ({ flows }) => {
  const last = flows.length - 1;
  const [selected, setSelected] = useState<number | null>(null);
  const active = Math.min(selected ?? last, last);
  const highest = Math.max(1, ...flows.flatMap(({ income, expense }) => [income, expense]));
  const height = (value: number) => `${(value / highest) * 100}%`;

  return (
    <>
      <h2 className="mb-3.5 text-[17px] font-semibold">{MONTH_NAMES[active]}</h2>
      <div className="flex flex-wrap gap-x-10 max-[380px]:gap-x-5 gap-y-2">
        <Figure label="In" color="linear-gradient(#A277FF, #5B74FF)" value={flows[active].income} />
        <Figure label="Out" color="linear-gradient(#FF8446, #F255A8)" value={flows[active].expense} />
      </div>
      <div className="relative flex h-[230px] mt-[18px]" onMouseLeave={() => setSelected(null)}>
        {MONTH_NAMES.map((name, i) => {
          const flow = flows[i];
          const label = (
            <span className={`h-6 pt-1.5 text-[13px] ${i === active ? 'font-semibold text-ink' : 'text-sub'}`}>{name[0]}</span>
          );
          if (!flow) {
            return (
              <span key={name} aria-hidden="true" className="flex-1 flex flex-col justify-end text-center opacity-50">{label}</span>
            );
          }
          const fade = `flex-1 flex justify-center transition-opacity duration-200 ${i === active ? '' : 'opacity-[.34]'}`;
          const animationDelay = `${i * 0.035}s`;
          return (
            <button
              key={name} type="button"
              onMouseEnter={() => setSelected(i)} onFocus={() => setSelected(i)} onClick={() => setSelected(i)}
              aria-label={`${name}, in ${formatCurrency(flow.income)}, out ${formatCurrency(flow.expense)}`}
              className="flex-1 min-w-0 flex flex-col rounded-lg"
            >
              <span className={`${fade} items-end`}>
                <span className="bar-up" style={{ height: height(flow.income), animationDelay }} />
              </span>
              <span className={`${fade} mt-[3px]`}>
                <span className="bar-down" style={{ height: height(flow.expense), animationDelay }} />
              </span>
              {label}
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-sub">In counts monthly fund and sponsors. Money that pays back a debt is not counted.</p>
    </>
  );
};

export default memo(FlowBars);
