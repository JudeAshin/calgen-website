import { adminApi } from '@/admin/services/adminApi';
import type { CoinPack, OfferState, PackInput, PearlConfig } from '@/admin/types/coins';

export const coinsService = {
  async listPacks(): Promise<CoinPack[]> {
    return (await adminApi<{ data: CoinPack[] }>('/coins/packs', 'GET')).data;
  },
  async createPack(input: PackInput): Promise<CoinPack> {
    return (await adminApi<{ data: CoinPack }>('/coins/packs', 'POST', { body: input })).data;
  },
  async updatePack(id: string, patch: Partial<PackInput> & { is_active?: boolean }): Promise<CoinPack> {
    return (await adminApi<{ data: CoinPack }>(`/coins/packs/${encodeURIComponent(id)}`, 'PATCH', { body: patch })).data;
  },
  getOffer(): Promise<OfferState> {
    return adminApi<OfferState>('/coins/offer', 'GET');
  },
  activateOffer(discount_percent: number) {
    return adminApi('/coins/offer/activate', 'POST', { body: { discount_percent } });
  },
  deactivateOffer() {
    return adminApi('/coins/offer/deactivate', 'POST');
  },
  async getPearlConfig(): Promise<PearlConfig> {
    return (await adminApi<{ data: PearlConfig }>('/coins/pearl-config', 'GET')).data;
  },
  async updatePearlConfig(patch: Partial<Omit<PearlConfig, 'updated_by' | 'updated_at'>>): Promise<PearlConfig> {
    return (await adminApi<{ data: PearlConfig }>('/coins/pearl-config', 'PATCH', { body: patch })).data;
  },
};
