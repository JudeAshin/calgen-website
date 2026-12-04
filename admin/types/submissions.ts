export type SubmissionType = 'contact' | 'host_application';
export type SubmissionStatus = 'new' | 'in_progress' | 'done';

export interface Submission {
  id: string;
  type: SubmissionType;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  extra: { gender?: string; languages?: string[] } | null;
  status: SubmissionStatus;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubmissionsQuery {
  type?: SubmissionType | '';
  status?: SubmissionStatus | '';
  search?: string;
  page?: number;
  limit?: number;
}

export interface SubmissionsResponse {
  success: boolean;
  summary: {
    new_total: number;
    new_contact: number;
    new_host_application: number;
    in_progress: number;
    done: number;
  };
  data: Submission[];
  pagination: { page: number; limit: number; total: number; total_pages: number };
}
