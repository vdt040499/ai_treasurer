import React from 'react';
import { Member } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { Debtor } from '../../utils/debts';
import { joinList } from '../../utils/text';
import { getLastMonthIndex, getMonthIndex, getMonths, getShortMonth, MONTH_NAMES } from '../../utils/time';
import Avatar from '../Avatar';
import PageTitle from '../PageTitle';
import PayButton, { Payments } from '../PayButton';
import YearSwitch, { Years } from '../YearSwitch';

// One colour per month, together they form the ribbon
const MONTH_COLORS = [
  '#7C9BFF', '#8490FF', '#8F83FF', '#9D76FF', '#AF6BFA', '#C562EC',
  '#DB5CD8', '#EC5BC0', '#F662A3', '#FB6F82', '#FE7E62', '#FF8E4A',
];

const ROW = 'grid items-center grid-cols-[186px_1fr_104px_132px] gap-x-[22px] max-[1090px]:grid-cols-[150px_1fr_90px_132px] max-[1090px]:gap-x-3.5';
const PAST_ROW = 'grid items-center grid-cols-[186px_1fr_146px] gap-x-[22px] max-[1090px]:grid-cols-[150px_1fr_146px] max-[1090px]:gap-x-3.5';
const CELLS = 'grid grid-cols-12 gap-[5px] max-[860px]:gap-[3px]';

type MonthStatus = 'paid' | 'waived' | 'unpaid' | 'none';

const getStatus = (member: Member, month: string, isAdvance: boolean): MonthStatus => {
  if (member.contributions.includes(month)) return 'paid';
  if (member.exempts.includes(month)) return 'waived';
  return isAdvance || member.fee_by_month[month] === undefined ? 'none' : 'unpaid';
};

/** The fee most members pay. */
const getUsualFee = (fees: number[]) => {
  const counts = new Map<number, number>();
  fees.forEach(fee => counts.set(fee, (counts.get(fee) ?? 0) + 1));
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
};

type FigureItem = [label: string, value: string];

const getMonthFigures = (members: Member[], debtors: Debtor[], month: string): FigureItem[] => {
  const name = MONTH_NAMES[getMonthIndex(month)];
  const due = members.filter(m => m.fee_by_month[month] !== undefined && !m.exempts.includes(month));
  const paid = due.filter(m => m.contributions.includes(month));
  return [
    [`Paid for ${name}`, `${paid.length} of ${due.length}`],
    [`Collected for ${name}`, formatCurrency(paid.reduce((sum, m) => sum + m.fee_by_month[month], 0))],
    ['Still owed', formatCurrency(debtors.reduce((sum, { totalDebt }) => sum + totalDebt, 0))],
  ];
};

const getYearFigures = (members: Member[], months: string[]): FigureItem[] => {
  const year = months[0].slice(0, 4);
  const isUnpaid = (member: Member) => months.some(month => getStatus(member, month, false) === 'unpaid');
  const collected = members
    .flatMap(m => m.contributions.filter(month => months.includes(month)).map(month => m.fee_by_month[month]))
    .reduce((sum, fee) => sum + fee, 0);
  return [
    [`Paid all of ${year}`, `${members.filter(m => !isUnpaid(m)).length} of ${members.length}`],
    [`Collected for ${year}`, formatCurrency(collected)],
  ];
};

const Figure: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <div className="text-[15px] text-sub">{label}</div>
    <div key={value} className="swap text-[26px] font-semibold tracking-[-0.03em] tabular-nums">{value}</div>
  </div>
);

const Key: React.FC<{ className: string; label: string }> = ({ className, label }) => (
  <span className="flex items-center gap-2">
    <span aria-hidden="true" className={`w-6 h-3.5 rounded ${className}`} />
    {label}
  </span>
);

interface MembersPageProps {
  years: Years;
  /** Covers every year, so a past year needs no loading. */
  members: Member[];
  debtors: Debtor[];
  payments: Payments;
  updatedAt: number | null;
}

const MembersPage: React.FC<MembersPageProps> = ({ years, members: everyone, debtors, payments, updatedAt }) => {
  const { selected: year, isPast } = years;
  const months = getMonths(year);
  const last = getLastMonthIndex(year);
  const currentMonth = months[last];

  // People who joined later have nothing to show in a past year
  const members = isPast
    ? everyone.filter(m => months.some(month => m.fee_by_month[month] !== undefined || m.exempts.includes(month)))
    : everyone;
  const getFee = (member: Member) => (isPast ? member.fee_by_month[currentMonth] : undefined) ?? member.monthly_fee;
  const usualFee = getUsualFee(members.map(getFee));

  // A payment covers everything a member owes, so debts and paying belong to the current year
  const figures = isPast ? getYearFigures(members, months) : getMonthFigures(members, debtors, currentMonth);
  const rowClass = isPast ? PAST_ROW : ROW;
  const debtorById = new Map(debtors.map(debtor => [debtor.id, debtor]));

  return (
    <>
      <div className="rise pt-[58px] pb-[34px]">
        <div className="flex flex-wrap justify-between items-center gap-x-8 gap-y-4">
          <PageTitle>Members</PageTitle>
          <YearSwitch view="members" years={years} label="Year" />
        </div>
        <div className="flex flex-wrap gap-x-[52px] gap-y-[18px] max-[860px]:gap-x-8 mt-6">
          {figures.map(([label, value]) => <Figure key={label} label={label} value={value} />)}
        </div>
      </div>

      <section aria-label={`Monthly fund, ${year}`} className="card mb-16 px-7 pt-2.5 pb-[22px] max-[860px]:px-[18px] max-[860px]:pt-1">
        <div aria-hidden="true" className={`${rowClass} max-[860px]:hidden pt-3.5 pb-2.5 text-[13px] text-sub`}>
          <span />
          <div className={`${CELLS} text-center`}>
            {months.map((month, i) => <span key={month}>{getShortMonth(i)}</span>)}
          </div>
          {!isPast && <span className="text-right">Owes</span>}
          <span />
        </div>

        <ul>
          {members.map((member, row) => {
            const debtor = debtorById.get(member.id);
            // The cells only show the selected year
            const earlierUnpaid = isPast ? '' : (debtor?.unpaidMonths ?? [])
              .filter(month => month < months[0])
              .map(month => `${getShortMonth(getMonthIndex(month))} ${month.slice(0, 4)}`)
              .join(', ');
            const statuses = months.map((month, i) => getStatus(member, month, i > last));
            const unpaidCount = statuses.filter(status => status === 'unpaid').length;
            const named = (status: MonthStatus) => joinList(MONTH_NAMES.filter((_, i) => statuses[i] === status));
            const label = [
              named('paid') && `Paid for ${named('paid')}`,
              named('unpaid') && `not paid for ${named('unpaid')}`,
              named('waived') && `waived for ${named('waived')}`,
            ].filter(Boolean).join('; ');

            return (
              <li key={member.id} className={`${rowClass} py-[11px] border-t border-line max-[860px]:grid-cols-[minmax(0,1fr)_auto] max-[860px]:gap-y-2.5 max-[860px]:py-3.5 max-[860px]:first:border-t-0`}>
                <div className="flex items-center gap-3 min-w-0 leading-[1.35]">
                  <Avatar id={member.id} name={member.name} photo={member.avatar} size={40} />
                  <div className="min-w-0">
                    <div className="font-semibold truncate" title={member.name}>{member.name}</div>
                    {getFee(member) !== usualFee && (
                      <div className="text-[13px] text-sub">{formatCurrency(getFee(member))} a month</div>
                    )}
                    {earlierUnpaid && <div className="text-[13px] text-[#A83A0B]">Not paid: {earlierUnpaid}</div>}
                  </div>
                </div>
                <div role="img" aria-label={label || 'No fund to pay yet'} className={`${CELLS} max-[860px]:col-span-full max-[860px]:row-start-2`}>
                  {statuses.map((status, i) => (
                    <span
                      key={i} title={status === 'none' ? undefined : `${MONTH_NAMES[i]}: ${status === 'unpaid' ? 'not paid' : status}`}
                      className={`month-cell h-7 rounded-[7px] ${status === 'unpaid' ? 'month-unpaid' : status === 'waived' ? 'month-waived' : status === 'none' ? 'bg-mist' : ''}`}
                      style={{
                        background: status === 'paid' ? MONTH_COLORS[i] : undefined,
                        animationDelay: `${(i * 0.035 + Math.min(row, 12) * 0.03).toFixed(3)}s`,
                      }}
                    />
                  ))}
                </div>
                {isPast ? (
                  <div className={`text-right ${unpaidCount > 0 ? 'font-semibold text-[#A83A0B]' : 'text-sub'}`}>
                    {unpaidCount === 0 ? 'All paid' : `${unpaidCount} ${unpaidCount === 1 ? 'month' : 'months'} unpaid`}
                  </div>
                ) : (
                  <>
                    <div className={`text-right tabular-nums ${debtor ? 'font-semibold text-[#A83A0B] max-[860px]:hidden' : 'text-sub'}`}>
                      {formatCurrency(debtor?.totalDebt ?? 0)}
                    </div>
                    <div className={`flex justify-end min-h-11 ${debtor ? '' : 'max-[860px]:hidden'}`}>
                      {debtor && <PayButton debtor={debtor} payments={payments} />}
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>

        <div className="flex flex-wrap gap-x-[26px] gap-y-2 pt-[18px] border-t border-line text-sm text-sub">
          <Key className="bg-gradient-to-r from-[#7C9BFF] via-[#C562EC] to-[#FF8E4A]" label="Paid" />
          <Key className="month-unpaid" label="Not paid" />
          <Key className="month-waived" label="Waived" />
          {usualFee !== undefined && <span>{formatCurrency(usualFee)} a month unless noted</span>}
          {updatedAt && (
            <span className="ml-auto max-[860px]:ml-0">
              Updated {new Date(updatedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      </section>
    </>
  );
};

export default MembersPage;
