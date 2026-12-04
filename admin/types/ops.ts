import type { AdminRole } from '@/admin/lib/roles';

export interface AdminAccount {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}

export interface AuditEntry {
  id: string;
  admin_id: string | null;
  admin_email: string | null;
  admin_role: string | null;
  /** change | view | denied | webhook */
  kind?: string;
  method: string;
  path: string;
  details: Record<string, unknown> | null;
  status_code: number;
  ip: string | null;
  created_at: string;
}

export interface Pagination { page: number; limit: number; total: number; total_pages: number }

export interface HostRow {
  id: string;
  user_id: string | null;
  name: string | null;
  username: string | null;
  phone: string | null;
  photo_url: string | null;
  languages: string[];
  verification_status: 'pending' | 'verified' | 'failed';
  is_online: boolean;
  rate_per_min: number;
  avg_rating: number;
  total_calls: number;
  total_earnings: number;
  created_at: string;
}

export interface HostDetail extends HostRow {
  email: string | null;
  gender: string | null;
  age: number | null;
  bio: string | null;
  coin_per_minute: number;
  stats: { calls: number; completed: number; minutes: number; earned: number };
  recent_calls: { id: string; caller_name: string | null; status: CallStatus; duration_seconds: number; host_earned: number; created_at: string }[];
}

export type CallStatus = 'initiated' | 'ringing' | 'accepted' | 'ongoing' | 'completed' | 'rejected' | 'missed' | 'failed';

export interface CallRow {
  id: string;
  caller_id: string;
  caller_name: string | null;
  caller_phone: string | null;
  host_id: string;
  host_name: string | null;
  host_phone: string | null;
  status: CallStatus;
  category: string | null;
  duration_seconds: number;
  coins_deducted: number;
  host_earned: number;
  admin_commission: number;
  ended_reason: string | null;
  created_at: string;
  ended_at: string | null;
}

export interface GameSetting {
  game_type: string;
  expected_minutes: number;
  full_bonus: number;
  half_bonus: number;
  updated_by: string | null;
  updated_at: string;
}

export interface GameSettingHistory {
  id: string;
  game_type: string;
  old_values: { expectedMinutes: number; fullBonus: number; halfBonus: number };
  new_values: { expectedMinutes: number; fullBonus: number; halfBonus: number };
  changed_by: string;
  changed_at: string;
}
