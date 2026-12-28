import React, { memo } from 'react';
import { DashboardStats } from '../types';
import { formatCurrency } from '../utils/currency';

interface DashboardProps {
  stats?: DashboardStats;
  isLoading: boolean;
}

const EMPTY_STATS: DashboardStats = { total_income: 0, total_expense: 0, balance: 0 };

const Dashboard: React.FC<DashboardProps> = ({ stats = EMPTY_STATS, isLoading }) => {
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-24 mb-2"></div>
              <div className="h-8 bg-slate-200 rounded w-32"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-500 to-orange-500 text-white shadow-lg">
          <p className="text-blue-100 text-sm font-medium">Dư quỹ hiện tại</p>
          <h3 className="text-3xl font-bold mt-1">{formatCurrency(stats.balance)}</h3>
        </div>
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <p className="text-slate-500 text-sm font-medium">Tổng thu <i>(bao gồm tiền thưởng)</i></p>
          <h3 className="text-3xl font-bold mt-1 text-blue-600">{formatCurrency(stats.total_income)}</h3>
        </div>
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <p className="text-slate-500 text-sm font-medium">Tổng chi</p>
          <h3 className="text-3xl font-bold mt-1 text-orange-600">{formatCurrency(stats.total_expense)}</h3>
        </div>
      </div>
    </div>
  );
};

export default memo(Dashboard);
