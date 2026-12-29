import { DashboardData, Transaction, TransactionType } from '../types';
import { getLastMonthIndex, getMonthIndex } from './time';

export interface MonthFlow {
  income: number;
  expense: number;
  /** Fund balance at the end of the month. */
  balance: number;
}

/**
 * The part of an income that reached the fund: paying back a debt does not count.
 * Null when the database function is too old to say what a transfer paid for.
 */
const getFundIncome = (transaction: Transaction): number | null => {
  if (!transaction.user_id) return transaction.amount;
  if (!transaction.entries) return null;
  return transaction.entries
    .filter(entry => entry.type === 'FUND')
    .reduce((sum, entry) => sum + entry.amount, 0);
};

/** One item per month of a year, up to the current month, or null when it cannot be worked out. */
export const getMonthFlows = ({ year, stats, transactions }: DashboardData): MonthFlow[] | null => {
  const last = getLastMonthIndex(year);
  const flows = Array.from({ length: last + 1 }, (): MonthFlow => ({ income: 0, expense: 0, balance: 0 }));

  for (const transaction of transactions) {
    const flow = flows[Math.min(getMonthIndex(transaction.transaction_date), last)];
    if (transaction.type === TransactionType.EXPENSE) {
      flow.expense += transaction.amount;
    } else {
      const income = getFundIncome(transaction);
      if (income === null) return null;
      flow.income += income;
    }
  }

  // Work backwards from the real balance, which also includes earlier years
  let balance = stats.closing_balance ?? stats.balance;
  for (const flow of [...flows].reverse()) {
    flow.balance = balance;
    balance += flow.expense - flow.income;
  }
  return flows;
};
