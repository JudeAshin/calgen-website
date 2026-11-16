import { adminApi } from '@/admin/services/adminApi';
import type { DashboardStats } from '@/admin/types/stats';

export const statsService = {
  getDashboardStats(): Promise<DashboardStats> {
    return adminApi<DashboardStats>('/stats', 'GET');
  },
};
