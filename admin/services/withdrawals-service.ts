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
  /** Needs the bank UTR, the exact amount sent (typed again), and a screenshot of the payment page. */
  markPaid(id: string, input: { utr: string; amount: number; proof: File }) {
    const form = new FormData();
    form.append('payout_reference', input.utr);
    form.append('confirm_amount', String(input.amount));
    form.append('confirm_not_paid_before', 'true');
    form.append('proof', input.proof);
    return adminApi(`/withdrawals/${encodeURIComponent(id)}/mark-paid`, 'POST', { body: form });
  },
  markFailed(id: string, reason: string) {
    return adminApi(`/withdrawals/${encodeURIComponent(id)}/mark-failed`, 'POST', { body: { reason } });
  },
  /** The payment screenshot, fetched with the admin's sign-in (it is not public). */
  proof(id: string): Promise<Blob> {
    return adminApi<Blob>(`/withdrawals/${encodeURIComponent(id)}/proof`, 'GET', { responseType: 'blob' });
  },
  exportCsv(params: WithdrawalQuery): Promise<string> {
    const { page: _p, limit: _l, ...filters } = params;
    return adminApi<string>(`/withdrawals/export${qs(filters)}`, 'GET', { responseType: 'text' });
  },
};
