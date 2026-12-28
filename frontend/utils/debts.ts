import { Member } from '../types';
import { joinList } from './text';
import { getCurrentMonthKey, getMonthIndex, MONTH_NAMES } from './time';

/** Members who owe money, largest debt first. */
export const getDebtors = (members: Member[]) => {
  const currentMonth = getCurrentMonthKey();

  return members
    .map(member => ({
      ...member,
      unpaidMonths: Object.keys(member.fee_by_month)
        .sort()
        .filter(month =>
          month <= currentMonth
          && !member.contributions.includes(month)
          && !member.exempts.includes(month)
        ),
      totalDebt: -member.debt_amount,
    }))
    .filter(member => member.totalDebt > 0)
    .sort((a, b) => b.totalDebt - a.totalDebt);
};

export type Debtor = ReturnType<typeof getDebtors>[number];

/** "November and December fund, tiền trà sữa" */
export const describeDebt = ({ unpaidMonths, debt_description }: Debtor) =>
  [
    unpaidMonths.length > 0 && `${joinList(unpaidMonths.map(month => MONTH_NAMES[getMonthIndex(month)]))} fund`,
    debt_description,
  ].filter(Boolean).join(', ') || 'Debt';
