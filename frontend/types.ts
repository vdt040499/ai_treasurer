
export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
}

export interface UserRef {
  id: number;
  name: string;
}

/** What a member's transfer paid for. */
export interface TransactionEntry {
  /** FUND: fee for `period_month`. DEBT: pays back a debt, described in `description`. */
  type: 'FUND' | 'DEBT';
  amount: number;
  period_month: string | null;
  description: string | null;
}

export interface Transaction {
  id: string | number;
  type: TransactionType;
  amount: number;
  transaction_date: string;
  description: string;
  food_name?: string | null;
  restaurant_name?: string | null;
  source_url?: string | null;
  image_url?: string | null;
  user?: UserRef | null;
  user_id?: number | null;
  created_at: string;
  /** Missing until the latest backend/sql/dashboard_performance.sql has been applied. */
  entries?: TransactionEntry[];
}

/** An expense that may be a dish. */
export type DishOrder = Pick<
  Transaction, 'description' | 'food_name' | 'restaurant_name' | 'source_url' | 'transaction_date'
>;

export interface Member {
  id: string;
  name: string;
  avatar: string | null;
  created_at: string;
  contributions: string[];
  exempts: string[];
  monthly_fee: number;
  /** Fee per month the member has to pay, keyed by YYYY-MM. Includes earlier years. */
  fee_by_month: Record<string, number>;
  /** Zero or negative: -50000 means the member owes 50,000. */
  debt_amount: number;
  debt_description: string;
}

export interface DashboardStats {
  total_income: number;
  total_expense: number;
  balance: number;
  /** Balance at the end of the requested year. Like `first_year`, missing until the latest SQL has been applied. */
  closing_balance?: number;
  /** Year of the oldest transaction. */
  first_year?: number | null;
}

export interface DashboardData {
  year: number;
  stats: DashboardStats;
  members: Member[];
  /** Of `year` only. */
  transactions: Transaction[];
  /** Of all years. Missing until the latest backend/sql/dashboard_performance.sql has been applied. */
  dish_orders?: DishOrder[] | null;
}
