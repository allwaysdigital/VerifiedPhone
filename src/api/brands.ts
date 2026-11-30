import { request } from './client';
import type { Brand } from '../types/domain';

export async function listBrands(): Promise<Brand[]> {
  return request<Brand[]>('/api/brands');
}

export async function createBrand(name: string): Promise<Brand> {
  return request<Brand>('/api/brands', { method: 'POST', body: { name } });
}

// Only brands the shop added can be removed; the server refuses defaults.
export async function deleteBrand(id: string): Promise<void> {
  await request<{ ok: boolean }>(`/api/brands/${id}`, { method: 'DELETE' });
}
