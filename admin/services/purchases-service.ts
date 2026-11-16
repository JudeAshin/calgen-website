import { adminApi } from '@/admin/services/adminApi';
import type { PurchaseQuery, PurchasesResponse } from '@/admin/types/purchases';

function qs(params: PurchaseQuery): string {
  const q = new URLSearchParams();
  (Object.entries(params) as [string, string | number | undefined][]).forEach(([k, v]) => {
    if (v !== undefined && v !== '') q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const purchasesService = {
  list(params: PurchaseQuery): Promise<PurchasesResponse> {
    return adminApi<PurchasesResponse>(`/coins/purchases${qs(params)}`, 'GET');
  },
  /** CSV of every purchase matching the filters (server caps at 10,000 rows). */
  exportCsv(params: PurchaseQuery): Promise<string> {
    const { page: _p, limit: _l, ...filters } = params;
    return adminApi<string>(`/coins/purchases/export${qs(filters)}`, 'GET', { responseType: 'text' });
  },
};
