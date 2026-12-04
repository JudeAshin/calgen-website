import { apiRequest } from '@/admin/services/adminApi';

import type {
  Report,
  ReportQueryParams,
  ReportsResponse,
  ReviewReportRequest,
  BannedUserQueryParams,
  BannedUsersResponse,
} from '@/admin/types/reports';

const reportApi_PREFIX = '/reports';

function reportApi<T = unknown>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET',
  body?: unknown,
): Promise<T> {
  return apiRequest<T>(`${reportApi_PREFIX}${path}`, method, { body });
}

export const reportsService = {
  // ─────────────────────────────────────────────────────────────
  // Get reports
  // GET /reports
  // ─────────────────────────────────────────────────────────────

  getReports(
    params: ReportQueryParams,
  ): Promise<ReportsResponse> {
    const query = new URLSearchParams();

    if (params.search) {
      query.set('search', params.search);
    }

    if (params.status) {
      query.set('status', params.status);
    }

    if (params.direction) {
      query.set('direction', params.direction);
    }

    if (params.severity) {
      query.set('severity', params.severity);
    }

    if (params.page) {
      query.set('page', String(params.page));
    }

    if (params.limit) {
      query.set('limit', String(params.limit));
    }

    const qs = query.toString();

    return reportApi<ReportsResponse>(
      `${qs ? `?${qs}` : ''}`,
      'GET',
    );
  },

  // ─────────────────────────────────────────────────────────────
  // Get report by ID
  // GET /reports/:id
  // ─────────────────────────────────────────────────────────────

  getReportById(
    id: string,
  ): Promise<Report> {
    return reportApi<Report>(
      `/${id}`,
      'GET',
    );
  },

  // ─────────────────────────────────────────────────────────────
  // Review report
  // PATCH /reports/:id/review
  // ─────────────────────────────────────────────────────────────

  reviewReport(
    id: string,
    data: ReviewReportRequest,
  ): Promise<Report> {
    return reportApi<Report>(
      `/${id}/review`,
      'PATCH',
      data,
    );
  },

  // ─────────────────────────────────────────────────────────────
  // Get banned users
  // GET /reports/banned/users
  // ─────────────────────────────────────────────────────────────

  getBannedUsers(
    params: BannedUserQueryParams,
  ): Promise<BannedUsersResponse> {
    const query = new URLSearchParams();

    if (params.role) {
      query.set('role', params.role);
    }

    if (params.page) {
      query.set('page', String(params.page));
    }

    if (params.limit) {
      query.set('limit', String(params.limit));
    }

    const qs = query.toString();

    return reportApi<BannedUsersResponse>(
      `/banned/users${qs ? `?${qs}` : ''}`,
      'GET',
    );
  },
};

