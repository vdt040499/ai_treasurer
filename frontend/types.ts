
export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
  DEBT = 'DEBT'
}

export interface UserRef {
  id: number;
  name: string;
}

export interface Transaction {
  id: string | number;
  type: TransactionType;
  amount: number;
  transaction_date?: string;
  description: string;
  food_name?: string | null;
  restaurant_name?: string | null;
  source_url?: string | null;
  image_url?: string | null;
  user?: UserRef | null;
  user_id?: number | null;
  created_at: string;
}

export interface Member {
  id: string;
  name: string;
  avatar: string | null;
  created_at: string;
  contributions: string[];
  exempts: string[];
  monthly_fee: number;
  /** Fee per month the member has to pay, keyed by YYYY-MM. */
  fee_by_month: Record<string, number>;
  /** Zero or negative: -50000 means the member owes 50,000. */
  debt_amount: number;
  debt_description: string;
}

export interface DashboardStats {
  total_income: number;
  total_expense: number;
  balance: number;
}

export interface PaidDebt {
  id: number;
  amount: number;
  description: string | null;
  created_at: string;
  user: UserRef | null;
}

export interface DashboardData {
  year: number;
  stats: DashboardStats;
  members: Member[];
  transactions: Transaction[];
  paid_debts: PaidDebt[];
}
