import { DashboardData } from '../types';
import { api } from './api';

export const getDashboard = async (year: number): Promise<DashboardData> => {
  const response = await api.get<DashboardData>('/dashboard', { params: { year } });
  return response.data;
};
