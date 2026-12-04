import { adminApi } from '@/admin/services/adminApi';
import type { AdminRole } from '@/admin/lib/roles';
import type {
  AdminAccount, AuditEntry, CallRow, GameSetting, GameSettingHistory, HostDetail, HostRow, Pagination,
} from '@/admin/types/ops';

function qs(params: Record<string, string | number | undefined | null>): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') q.set(k, String(v)); });
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const adminsService = {
  me: () => adminApi<{ data: AdminAccount }>('/me'),
  list: () => adminApi<{ data: AdminAccount[] }>('/admins'),
  create: (b: { name: string; email: string; role: AdminRole; password: string }) =>
    adminApi<{ data: AdminAccount }>('/admins', 'POST', { body: b }),
  update: (id: string, b: { name?: string; role?: AdminRole; is_active?: boolean }) =>
    adminApi<{ data: AdminAccount }>(`/admins/${encodeURIComponent(id)}`, 'PATCH', { body: b }),
  resetPassword: (id: string, password: string) =>
    adminApi(`/admins/${encodeURIComponent(id)}/reset-password`, 'POST', { body: { password } }),
  changeOwnPassword: (current_password: string, new_password: string) =>
    adminApi('/me/password', 'POST', { body: { current_password, new_password } }),
  auditLog: (p: { page?: number; limit?: number; admin_id?: string; search?: string; kind?: string }) =>
    adminApi<{ data: AuditEntry[]; pagination: Pagination }>(`/audit-log${qs(p)}`),
};

export const hostsService = {
  list: (p: { search?: string; verification?: string; online?: string; page?: number; limit?: number }) =>
    adminApi<{
      summary: { total: number; verified: number; pending: number; online_now: number };
      data: HostRow[];
      pagination: Pagination;
    }>(`/hosts${qs(p)}`),
  detail: (id: string) => adminApi<{ data: HostDetail }>(`/hosts/${encodeURIComponent(id)}`),
};

export const callsService = {
  list: (p: { status?: string; search?: string; from?: string; to?: string; page?: number; limit?: number }) =>
    adminApi<{
      summary: { today_calls: number; today_completed: number; today_unanswered: number; today_minutes: number; today_coins: number; live_now: number };
      data: CallRow[];
      pagination: Pagination;
    }>(`/calls${qs(p)}`),
};

export const gameSettingsService = {
  list: () => adminApi<{ data: GameSetting[] }>('/game-settings'),
  history: (type: string) => adminApi<{ data: GameSettingHistory[] }>(`/game-settings/${encodeURIComponent(type)}/history`),
  update: (type: string, b: { expectedMinutes?: number; fullBonus?: number; halfBonus?: number }) =>
    adminApi<{ data: GameSetting }>(`/game-settings/${encodeURIComponent(type)}`, 'PATCH', { body: b }),
};
