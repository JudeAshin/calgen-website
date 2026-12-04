export type WithdrawalStatus = 'pending' | 'processed' | 'failed';

export interface WithdrawalRow {
  id: string;
  host_id: string;
  user_id: string;
  host_name: string | null;
  host_phone: string | null;
  amount: number;
  platform_fee: number;
  amount_to_pay: number;
  status: WithdrawalStatus;
  failure_reason: string | null;
  payout_reference: string | null;
  processed_at: string | null;
  created_at: string;
  account_number: string | null;
  bank_name: string | null;
}

export interface WithdrawalsResponse {
  success: boolean;
  summary: {
    pending_count: number;
    pending_to_pay: number;
    oldest_pending: string | null;
    paid_count: number;
    paid_amount: number;
    fees_collected: number;
    failed_count: number;
    failed_amount: number;
  };
  pagination: { page: number; limit: number; total: number; total_pages: number };
  data: WithdrawalRow[];
}

export interface WithdrawalDetail {
  success: boolean;
  withdrawal: {
    id: string;
    status: WithdrawalStatus;
    amount: number;
    platform_fee: number;
    amount_to_pay: number;
    failure_reason: string | null;
    payout_reference: string | null;
    processed_by: string | null;
    has_proof?: boolean;
    processed_at: string | null;
    created_at: string;
  };
  host: { id: string; user_id: string; name: string | null; phone: string | null; email: string | null; current_earnings: number };
  bank: {
    account_holder_name: string;
    account_number: string;
    ifsc_code: string;
    bank_name: string | null;
    verification_status: string;
  } | null;
  kyc_status: string | null;
  ledger: { id: string; type: string; amount: number; note: string | null; created_at: string }[];
}

export interface WithdrawalQuery {
  status?: WithdrawalStatus | '';
  search?: string;
  page?: number;
  limit?: number;
}
