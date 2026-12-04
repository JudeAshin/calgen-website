import { adminApi } from '@/admin/services/adminApi';
import type { Submission, SubmissionsQuery, SubmissionsResponse, SubmissionStatus } from '@/admin/types/submissions';

function qs(params: SubmissionsQuery): string {
  const q = new URLSearchParams();
  (Object.entries(params) as [string, string | number | undefined][]).forEach(([k, v]) => {
    if (v !== undefined && v !== '') q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const submissionsService = {
  list(params: SubmissionsQuery): Promise<SubmissionsResponse> {
    return adminApi<SubmissionsResponse>(`/web-submissions${qs(params)}`, 'GET');
  },
  update(id: string, body: { status?: SubmissionStatus; admin_note?: string }) {
    return adminApi<{ success: boolean; data: Submission }>(`/web-submissions/${encodeURIComponent(id)}`, 'PATCH', { body });
  },
};
