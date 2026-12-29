import React, { memo, useState } from 'react';
import { formatCurrency } from '../utils/currency';
import { smoothPath, Point } from '../utils/curve';
import { MonthFlow } from '../utils/monthFlow';
import { getShortMonth, MONTH_NAMES } from '../utils/time';

// Room above the highest point, in percent of the chart height
const HEADROOM = 8;

const monthX = (index: number) => (index * 100) / 11;

interface BalanceChartProps {
  flows: MonthFlow[];
  /** Shown next to the month, for a year that is over. */
  year: number | null;
}

/** Fund balance at the end of each month. Hover, tap or focus a month to see its figures. */
const BalanceChart: React.FC<BalanceChartProps> = ({ flows, year }) => {
  const last = flows.length - 1;
  const [selected, setSelected] = useState<number | null>(null);
  const active = Math.min(selected ?? last, last);
  const flow = flows[active];

  const balances = flows.map(({ balance }) => balance);
  const low = Math.min(0, ...balances);
  const high = Math.max(...balances, low + 1);
  const valueY = (value: number) => 100 - ((value - low) / (high - low)) * (100 - HEADROOM);

  // The drawing is 1000 x 200 and stretches to the width of the page
  const points = balances.map((balance, i): Point => [monthX(i) * 10, valueY(balance) * 2]);
  const curve = smoothPath(points);
  const markPosition = { left: `${monthX(active)}%`, top: `${valueY(flow.balance)}%` };

  return (
    <div>
      <div className="relative h-[190px] mx-3 mt-[58px]" onMouseLeave={() => setSelected(null)}>
        <div className="chart-wipe absolute inset-0">
          <svg aria-hidden="true" viewBox="0 0 1000 200" preserveAspectRatio="none" className="block w-full h-full overflow-visible">
            <defs>
              <linearGradient id="balance-line" gradientUnits="userSpaceOnUse" x1="0" x2="1000" y1="0" y2="0">
                <stop offset="0" stopColor="#6F8BFF" />
                <stop offset=".4" stopColor="#9A62FF" />
                <stop offset=".72" stopColor="#F255C4" />
                <stop offset="1" stopColor="#FF8446" />
              </linearGradient>
              <linearGradient id="balance-fade" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#fff" />
                <stop offset="1" stopColor="#000" />
              </linearGradient>
              <mask id="balance-mask" maskUnits="userSpaceOnUse" x="0" y="-20" width="1000" height="220">
                <rect y="-20" width="1000" height="220" fill="url(#balance-fade)" />
              </mask>
            </defs>
            <g mask="url(#balance-mask)">
              <path d={`${curve}L${points[last][0]} 200L0 200Z`} fill="url(#balance-line)" fillOpacity=".24" />
            </g>
            <path
              d={curve} fill="none" stroke="url(#balance-line)" strokeWidth="4"
              strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>

        {low < 0 && (
          <div
            aria-hidden="true" className="absolute inset-x-0 border-t border-dashed border-[#AEB5CE] text-[13px] text-sub"
            style={{ top: `${valueY(0)}%` }}
          >
            <span className="absolute left-0 top-1">0đ</span>
          </div>
        )}

        <div aria-hidden="true" className="chart-mark absolute" style={markPosition}>
          <span className="ping-dot absolute -left-[11px] -top-[11px] w-[22px] h-[22px] rounded-full bg-[#FF8446]" />
          <span className="absolute -left-[9px] -top-[9px] w-[18px] h-[18px] rounded-full bg-white border-4 border-ink" />
        </div>
        <div
          aria-hidden="true"
          className="chart-mark absolute px-[13px] py-[7px] rounded-[10px] bg-ink text-white text-sm font-semibold whitespace-nowrap tabular-nums"
          style={{ ...markPosition, transform: `translate(-${monthX(active)}%, -58px)` }}
        >
          {formatCurrency(flow.balance)}
        </div>

        {MONTH_NAMES.map((name, i) => (
          <React.Fragment key={name}>
            <span
              aria-hidden="true"
              className={`absolute -bottom-[34px] -translate-x-1/2 text-[13px] ${i === active ? 'font-semibold text-ink' : 'text-sub'} ${i > last ? 'opacity-50' : ''}`}
              style={{ left: `${monthX(i)}%` }}
            >
              <span className="max-[480px]:hidden">{getShortMonth(i)}</span>
              <span className="min-[481px]:hidden">{name[0]}</span>
            </span>
            {i <= last && (
              <button
                type="button"
                onMouseEnter={() => setSelected(i)} onFocus={() => setSelected(i)} onClick={() => setSelected(i)}
                aria-label={`${name}, balance ${formatCurrency(flows[i].balance)}, in ${formatCurrency(flows[i].income)}, out ${formatCurrency(flows[i].expense)}`}
                className="absolute -top-10 -bottom-[38px] rounded-lg"
                style={{ left: `${monthX(i - 0.5)}%`, width: `${100 / 11}%` }}
              />
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="flex flex-wrap gap-x-[22px] gap-y-1 mt-[52px] text-[15px] text-sub tabular-nums">
        <span className="font-semibold text-ink">{MONTH_NAMES[active]} {year}</span>
        <span>In {formatCurrency(flow.income)}</span>
        <span>Out {formatCurrency(flow.expense)}</span>
      </div>
    </div>
  );
};

export default memo(BalanceChart);
