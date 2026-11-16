export type PurchaseStatus = 'success' | 'failed' | 'refunded';

export interface PurchaseRow {
  id: string;
  user_id: string;
  user_name: string | null;
  user_phone: string | null;
  amount: number;
  coins: number;
  base_coins: number | null;
  offer_percent: number | null;
  pack_name: string | null;
  payment_id: string;
  order_id: string | null;
  status: PurchaseStatus;
  created_at: string;
}

export interface PurchasesResponse {
  success: boolean;
  summary: {
    orders: number;
    successful: number;
    refunded: number;
    failed: number;
    revenue: number;
    coins: number;
    bonus_coins: number;
    buyers: number;
  };
  packs: string[];
  pagination: { page: number; limit: number; total: number; total_pages: number };
  data: PurchaseRow[];
}

export interface PurchaseQuery {
  status?: PurchaseStatus | '';
  search?: string;
  pack?: string;
  from_date?: string;
  to_date?: string;
  page?: number;
  limit?: number;
}
