import { adminApi } from '@/admin/services/adminApi';
import type {
  PagedResponse,
  UserCallRow,
  UserDetailResponse,
  UserQueryParams,
  UsersResponse,
  UserWalletTx,
} from '@/admin/types/users';

function buildQuery(params: UserQueryParams): string {
  const query = new URLSearchParams();

  if (params.type) query.set('type', params.type);
  if (params.period && params.period !== 'all' && params.period !== 'custom') {
    query.set('period', params.period);
  }
  if (params.period === 'custom') {
    if (params.from_date) query.set('from_date', params.from_date);
    if (params.to_date) query.set('to_date', params.to_date);
  }
  if (params.search) query.set('search', params.search);
  if (params.languages && params.languages.length > 0) {
    query.set('languages', params.languages.join(','));
  }
  if (params.gender) query.set('gender', params.gender);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));

  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export const usersService = {
  getUsers(params: UserQueryParams): Promise<UsersResponse> {
    return adminApi<UsersResponse>(`/users${buildQuery(params)}`, 'GET');
  },

  getUserDetail(id: string): Promise<UserDetailResponse> {
    return adminApi<UserDetailResponse>(`/users/${encodeURIComponent(id)}`, 'GET');
  },

  getUserCalls(id: string, page = 1, limit = 10): Promise<PagedResponse<UserCallRow>> {
    return adminApi(`/users/${encodeURIComponent(id)}/calls?page=${page}&limit=${limit}`, 'GET');
  },

  getUserWalletTransactions(id: string, page = 1, limit = 10): Promise<PagedResponse<UserWalletTx>> {
    return adminApi(`/users/${encodeURIComponent(id)}/wallet-transactions?page=${page}&limit=${limit}`, 'GET');
  },

  banUser(id: string, reason?: string) {
    return adminApi<{ success: boolean }>(`/users/${encodeURIComponent(id)}/ban`, 'POST', {
      body: { reason: reason?.trim() || undefined },
    });
  },

  unbanUser(id: string) {
    return adminApi<{ success: boolean }>(`/users/${encodeURIComponent(id)}/unban`, 'POST');
  },

  /** CSV of every user matching the filters (not just the visible page). */
  exportUsersCsv(params: UserQueryParams): Promise<string> {
    const { page: _page, limit: _limit, ...filters } = params;
    return adminApi<string>(`/users/export${buildQuery(filters)}`, 'GET', { responseType: 'text' });
  },
};
