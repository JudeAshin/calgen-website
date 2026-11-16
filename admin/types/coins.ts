export interface CoinPack {
  id: string;
  pack_name: string;
  price: number;
  coins: number;
  is_active: boolean;
  purchases: number;
  revenue: number;
}

export interface OfferHistoryRow {
  id: string;
  discount_percent: number;
  started_at: string;
  ended_at: string | null;
  activated_by: string | null;
}

export interface OfferState {
  allowed_percents: number[];
  current: { is_active: boolean; discount_percent: number };
  history: OfferHistoryRow[];
}

export interface PearlConfig {
  starter_coins: number;
  popular_coins: number;
  value_coins: number;
  premium_coins: number;
  ultimate_coins: number;
  pearl_per_coin: number;
  updated_by: string | null;
  updated_at: string;
}

export type PackInput = { pack_name: string; price: number; coins: number };
