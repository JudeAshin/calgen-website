import { apiRequest } from '@/admin/services/adminApi';
import type {
  AppLogoState,
  CreateSchedulePayload,
  FestivalSchedule,
  RunCheckResult,
  UpdateSchedulePayload,
} from '@/admin/types/logos';

const logoApi_PREFIX = '/festival-logo';

function logoApi<T = unknown>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET',
  body?: unknown,
): Promise<T> {
  return apiRequest<T>(`${logoApi_PREFIX}${path}`, method, { body });
}

export const logosService = {
  getCurrentLogoState(): Promise<AppLogoState> {
    return logoApi<AppLogoState>(
      '/current',
      'GET',
    );
  },

  /** Server-side paged list (newest festivals first). */
  getSchedulesPage(page: number, limit = 20): Promise<{ data: FestivalSchedule[]; pagination: { page: number; limit: number; total: number; total_pages: number } }> {
    return logoApi(`/schedules?page=${page}&limit=${limit}`, 'GET');
  },

  getSchedules(): Promise<FestivalSchedule[]> {
    return logoApi<FestivalSchedule[]>(
      '/schedules',
      'GET',
    );
  },

  getSchedule(id: string): Promise<FestivalSchedule> {
    return logoApi<FestivalSchedule>(
      `/schedules/${id}`,
      'GET',
    );
  },

  createSchedule(
    data: CreateSchedulePayload,
  ): Promise<FestivalSchedule> {
    return logoApi<FestivalSchedule>(
      '/schedules',
      'POST',
      data,
    );
  },

  updateSchedule(
    id: string,
    data: UpdateSchedulePayload,
  ): Promise<FestivalSchedule> {
    return logoApi<FestivalSchedule>(
      `/schedules/${id}`,
      'PATCH',
      data,
    );
  },

  deleteSchedule(id: string): Promise<{ message: string }> {
    return logoApi<{ message: string }>(
      `/schedules/${id}`,
      'DELETE',
    );
  },

  triggerLogo(
    logoType: string,
  ): Promise<{ message: string; logo_type: string }> {
    return logoApi<{ message: string; logo_type: string }>(
      `/trigger/${logoType}`,
      'POST',
      {},
    );
  },

  runCheck(
    force?: boolean,
    date?: string,
  ): Promise<RunCheckResult> {
    const query = new URLSearchParams();

    if (force) {
      query.set('force', 'true');
    }

    if (date) {
      query.set('date', date);
    }

    const qs = query.toString();

    return logoApi<RunCheckResult>(
      `/run-check${qs ? `?${qs}` : ''}`,
      'POST',
      {},
    );
  },

  seedSchedules(): Promise<{ message: string }> {
    return logoApi<{ message: string }>(
      '/seed',
      'POST',
      {},
    );
  },
};