import { adminApi } from '@/admin/services/adminApi';
import type { WithdrawalDetail, WithdrawalQuery, WithdrawalsResponse } from '@/admin/types/withdrawals';

function qs(params: WithdrawalQuery): string {
  const q = new URLSearchParams();
  (Object.entries(params) as [string, string | number | undefined][]).forEach(([k, v]) => {
    if (v !== undefined && v !== '') q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const withdrawalsService = {
  list(params: WithdrawalQuery): Promise<WithdrawalsResponse> {
    return adminApi<WithdrawalsResponse>(`/withdrawals${qs(params)}`, 'GET');
  },
  detail(id: string): Promise<WithdrawalDetail> {
    return adminApi<WithdrawalDetail>(`/withdrawals/${encodeURIComponent(id)}`, 'GET');
  },
  markPaid(id: string, payout_reference: string) {
    return adminApi(`/withdrawals/${encodeURIComponent(id)}/mark-paid`, 'POST', { body: { payout_reference } });
  },
  markFailed(id: string, reason: string) {
    return adminApi(`/withdrawals/${encodeURIComponent(id)}/mark-failed`, 'POST', { body: { reason } });
  },
  exportCsv(params: WithdrawalQuery): Promise<string> {
    const { page: _p, limit: _l, ...filters } = params;
    return adminApi<string>(`/withdrawals/export${qs(filters)}`, 'GET', { responseType: 'text' });
  },
};
