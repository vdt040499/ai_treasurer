import React from 'react';
import { View } from '../hooks/useView';

export interface Years {
  /** Every year with data, oldest first. The last one is the current year. */
  all: number[];
  selected: number;
  /** The selected year is over. */
  isPast: boolean;
}

interface YearSwitchProps {
  view: View;
  years: Years;
  label: string;
}

/** Links to the same page in another year. Hidden while there is only one year. */
const YearSwitch: React.FC<YearSwitchProps> = ({ view, years: { all, selected }, label }) => {
  if (all.length < 2) return null;
  const current = all[all.length - 1];

  return (
    <nav aria-label={label} className="max-w-full p-1 rounded-[26px] bg-mist overflow-x-auto">
      <div className="relative flex w-max">
        <span
          aria-hidden="true" className="knob absolute inset-y-0 left-0 w-[72px] rounded-[22px] bg-ink"
          style={{ transform: `translateX(${all.indexOf(selected) * 100}%)` }}
        />
        {all.map(year => (
          <a
            key={year} href={year === current ? `#${view}` : `#${view}/${year}`}
            aria-current={year === selected ? 'true' : undefined}
            className={`relative grid place-items-center w-[72px] h-11 rounded-[22px] text-[15px] font-semibold tabular-nums transition-colors duration-300 ${year === selected ? 'text-white' : 'text-sub'}`}
          >
            {year}
          </a>
        ))}
      </div>
    </nav>
  );
};

export default YearSwitch;
