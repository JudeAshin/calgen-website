export type UserType = 'caller' | 'host';

export type Gender = 'male' | 'female' | 'other';

export type Period =
  | 'all'
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'last_month'
  | 'custom';

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export interface UserSummary {
  total: number;
  callers: number;
  hosts: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface HostDetails {
  languages?: string[];
  base_caller_rate?: number;
  base_host_rate?: number;
  rate_per_min?: number;
  coin_per_minute?: number;
  verification_status?: VerificationStatus | string;
  avg_rating?: number;
  total_calls?: number;
  is_online?: boolean;
  total_earnings?: number;
}

export interface User {
  id: string;
  name: string;
  username?: string;
  phone?: string;
  email?: string;
  photo_url?: string;
  age?: number;
  gender?: Gender | string;
  user_type: UserType;
  preferred_languages?: string[];
  created_at?: string;
  is_profile_complete?: boolean;
  is_voice_verified?: boolean;
  xp?: number;
  level?: number;
  rating?: number | string | null;
    total_ratings?: number;
  host?: HostDetails;
  is_banned?: boolean;
}

export interface UsersResponse {
  success: boolean;
  summary: UserSummary;
  pagination: Pagination;
  data: User[];
}

export interface UserQueryParams {
  type?: UserType;
  period?: Period;
  from_date?: string;
  to_date?: string;
  search?: string;
  languages?: string[];
  gender?: string;
  page?: number;
  limit?: number;
}

export interface UserCallRow {
  id: string;
  status: string;
  created_at: string;
  duration_seconds: number;
  billable_minutes: number;
  coins_deducted: number;
  host_earned: number;
  ended_reason: string | null;
  caller_name: string | null;
  host_name: string | null;
}

export interface UserWalletTx {
  id: string;
  type: string;
  /** Signed: + came in, − went out. */
  amount: number;
  /** Which balance: coins, pearls or inr (earnings). null = information only. */
  unit?: 'coins' | 'pearls' | 'inr' | null;
  source?: 'wallet' | 'host' | 'chat';
  note: string | null;
  call_id: string | null;
  created_at: string;
}

export interface UserDetailResponse {
  success: boolean;
  user: User & { overall_rating?: string | number; referral_code?: string | null };
  host: {
    id: string;
    languages?: string[];
    verification_status?: string;
    is_online?: boolean;
    avg_rating?: number | string;
    total_calls?: number;
    rate_per_min?: number | string;
    coin_per_minute?: number | string;
  } | null;
  wallet: { coins: number; pearls: number; earnings: number };
  ban: { is_banned: boolean; ban_message: string | null; banned_since: string | null };
  stats: {
    reports_received: number;
    calls_total: number;
    calls_completed: number;
    talk_minutes: number;
    coins_spent: number;
    host_earned: number;
  };
  recent_calls: UserCallRow[];
  recent_wallet_transactions: UserWalletTx[];
}

export interface PagedResponse<T> {
  success: boolean;
  data: T[];
  pagination: Pagination;
}
