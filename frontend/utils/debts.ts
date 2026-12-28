import { Member } from '../types';
import { getCurrentMonthKey } from './time';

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
