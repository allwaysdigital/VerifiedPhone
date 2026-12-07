import { request, requestForm, imageFieldToFormFile } from './client';
import { resolveUrl } from './config';
import type { Shop, Subscription } from '../types/domain';

type RawShopResponse = {
  id: string;
  shopName: string;
  gstNumber: string;
  address: string;
  contactNumber: string;
  logoUrl: string | null;
  phoneNumber?: string;
  profileCompleted?: boolean;
  subscription: Subscription;
};

export type ShopWithSubscription = { shop: Shop; subscription: Subscription };

function toClient(raw: RawShopResponse): ShopWithSubscription {
  return {
    shop: {
      id: raw.id,
      shopName: raw.shopName,
      gstNumber: raw.gstNumber,
      address: raw.address,
      contactNumber: raw.contactNumber,
      logoUrl: resolveUrl(raw.logoUrl),
      phoneNumber: raw.phoneNumber,
      profileCompleted: raw.profileCompleted ?? false,
    },
    subscription: raw.subscription,
  };
}

export async function getMyShop(): Promise<ShopWithSubscription> {
  const raw = await request<RawShopResponse>('/api/shops/me');
  return toClient(raw);
}

export type ShopDetailsInput = {
  shopName: string;
  gstNumber: string;
  address: string;
  contactNumber: string;
  logoUri?: string | null;
};

export async function registerShop(input: ShopDetailsInput): Promise<ShopWithSubscription> {
  const raw = await requestForm<RawShopResponse>('/api/shops/register', {
    shopName: input.shopName,
    gstNumber: input.gstNumber,
    address: input.address,
    contactNumber: input.contactNumber,
    shopLogo: imageFieldToFormFile(input.logoUri ?? null),
  });
  return toClient(raw);
}

export async function updateShop(input: ShopDetailsInput): Promise<ShopWithSubscription> {
  const raw = await requestForm<RawShopResponse>(
    '/api/shops/me',
    {
      shopName: input.shopName,
      gstNumber: input.gstNumber,
      address: input.address,
      contactNumber: input.contactNumber,
      shopLogo: imageFieldToFormFile(input.logoUri ?? null),
    },
    { method: 'PATCH' },
  );
  return toClient(raw);
}

// Permanently deletes this shop account (profile, login, own brands) and
// cancels any AutoPay subscription. Phone records are kept per the policy.
export async function deleteMyAccount(): Promise<void> {
  await request<{ ok: boolean }>('/api/shops/me', { method: 'DELETE' });
}
