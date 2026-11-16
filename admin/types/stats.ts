export interface TrendPoint {
  date: string;
  value: number;
}

export interface DashboardStats {
  generated_at: string;
  users: { total: number; callers: number; hosts: number; new_24h: number; new_7d: number };
  hosts: { total: number; online: number; verified: number };
  calls: { completed: number; talk_minutes: number; active_now: number; last_24h: number };
  revenue: {
    total_inr: number;
    total_coins: number;
    purchases: number;
    last_24h_inr: number;
    last_30d_inr: number;
    platform_commission: number;
    host_earnings: number;
  };
  withdrawals: { pending_count: number; pending_amount: number; paid_count: number; paid_amount: number };
  queues: { kyc_pending: number; reports_open: number; withdrawals_pending: number };
  trends: { calls: TrendPoint[]; sales_inr: TrendPoint[]; new_users: TrendPoint[] };
}
