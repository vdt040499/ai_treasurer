import { getPicture, splitDishName } from '../data/dishes';
import { Transaction, TransactionEntry, TransactionType } from '../types';
import { joinList } from './text';
import { getCurrentYear, getMonthIndex, MONTH_NAMES } from './time';

export type TransactionKind = 'fund' | 'spending' | 'sponsor';

/** A transaction as shown in a list. */
export interface TransactionItem {
  id: string | number;
  kind: TransactionKind;
  date: string;
  title: string;
  detail: string;
  /** Negative for spending. */
  amount: number;
  userId: string | null;
  /** Dish drawing, for spending. */
  picture: string | null;
}

const describeMonth = (month: string) => {
  const year = month.slice(0, 4);
  const name = MONTH_NAMES[getMonthIndex(month)];
  return year === String(getCurrentYear()) ? name : `${name} ${year}`;
};

/** "November and December fund, debt: Pizza" */
const describeEntries = (entries: TransactionEntry[] = []) => {
  const months = entries.flatMap(entry =>
    entry.type === 'FUND' && entry.period_month ? [describeMonth(entry.period_month)] : []
  );
  const debts = entries.filter(entry => entry.type === 'DEBT');
  const debtNames = debts.flatMap(entry => entry.description?.trim() || []);

  return [
    months.length > 0 && `${joinList(months)} fund`,
    debts.length > 0 && (debtNames.length > 0 ? `debt: ${debtNames.join(', ')}` : 'debt'),
  ].filter(Boolean).join(', ').replace(/^debt/, 'Debt');
};

export const toTransactionItem = (transaction: Transaction): TransactionItem => {
  const { id, type, amount, description, transaction_date: date, user, user_id } = transaction;

  if (type === TransactionType.EXPENSE) {
    const { name, shop } = splitDishName(transaction);
    return {
      id, date, kind: 'spending', title: name, detail: shop || 'Spending', amount: -amount,
      userId: null, picture: getPicture(name),
    };
  }
  if (!user_id) {
    return { id, date, kind: 'sponsor', title: description, detail: 'Sponsor', amount, userId: null, picture: null };
  }
  return {
    id, date, kind: 'fund', title: user?.name || description,
    detail: describeEntries(transaction.entries) || 'Fund',
    amount, userId: String(user_id), picture: null,
  };
};
