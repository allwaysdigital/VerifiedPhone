import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { subscribeToAuthState } from '../auth/session';
import { createBrand as apiCreateBrand, deleteBrand as apiDeleteBrand, listBrands } from '../api/brands';
import { sortBrands } from '../utils/brands';
import {
  createDevice as apiCreateDevice,
  updateDevice as apiUpdateDevice,
  listDevices,
  markDeviceSold as apiMarkDeviceSold,
  type DeviceCreateInput,
  type DeviceUpdateInput,
  type MarkDeviceSoldInput,
} from '../api/devices';
import type { UploadProgress } from '../api/client';
import {
  getMyShop,
  registerShop as apiRegisterShop,
  updateShop as apiUpdateShop,
  type ShopDetailsInput,
} from '../api/shop';
import {
  cancelSubscription as apiCancelSubscription,
  startTrial as apiStartTrial,
} from '../api/subscription';
import {
  logFirstPhoneAdded,
  logFirstSaleCompleted,
  logRegistrationCompleted,
  reportFirstSubscription,
} from '../analytics/metaEvents';
import type { Brand, Device, PlanId, Shop, Subscription } from '../types/domain';

export type ShopDataState = {
  shop: Shop | null;
  devices: Device[];
  brands: Brand[];
  subscription: Subscription | null;
  loading: boolean;
  error: string | null;
  refetchAll: () => Promise<void>;
  createDevice: (input: DeviceCreateInput, onProgress?: UploadProgress) => Promise<Device>;
  updateDevice: (id: string, input: DeviceUpdateInput, onProgress?: UploadProgress) => Promise<Device>;
  markDeviceSold: (id: string, input: MarkDeviceSoldInput) => Promise<Device>;
  createBrand: (name: string) => Promise<Brand>;
  deleteBrand: (id: string) => Promise<void>;
  registerShop: (input: ShopDetailsInput) => Promise<Shop>;
  updateShop: (input: ShopDetailsInput) => Promise<Shop>;
  startTrial: (planId: PlanId) => Promise<Subscription>;
  cancelSubscription: () => Promise<Subscription>;
};

export const ShopDataContext = createContext<ShopDataState | null>(null);

export function ShopDataProvider({ children }: { children: React.ReactNode }) {
  const [shop, setShop] = useState<Shop | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [shopResult, devicesResult, brandsResult] = await Promise.all([
        getMyShop(),
        listDevices(),
        listBrands(),
      ]);
      setShop(shopResult.shop);
      setSubscription(shopResult.subscription);
      setDevices(devicesResult);
      setBrands(sortBrands(brandsResult));
      // Every confirmed payment ends in a refetch, and so does the next launch
      // if the app was closed while paying.
      if (shopResult.subscription.status === 'active') {
        reportFirstSubscription();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load shop data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(signedIn => {
      if (signedIn) {
        fetchAll();
      } else {
        setShop(null);
        setDevices([]);
        setBrands([]);
        setSubscription(null);
      }
    });
    return unsubscribe;
  }, [fetchAll]);

  const createDevice = useCallback(async (input: DeviceCreateInput, onProgress?: UploadProgress) => {
    const { device, isFirstPurchase } = await apiCreateDevice(input, onProgress);
    if (isFirstPurchase) {
      logFirstPhoneAdded();
    }
    setDevices(prev => [device, ...prev]);
    return device;
  }, []);

  const updateDevice = useCallback(
    async (id: string, input: DeviceUpdateInput, onProgress?: UploadProgress) => {
      const updated = await apiUpdateDevice(id, input, onProgress);
      setDevices(prev => prev.map(d => (d.id === id ? updated : d)));
      return updated;
    },
    [],
  );

  const markDeviceSold = useCallback(async (id: string, input: MarkDeviceSoldInput) => {
    const { device: updated, isFirstSale } = await apiMarkDeviceSold(id, input);
    if (isFirstSale) {
      logFirstSaleCompleted();
    }
    setDevices(prev => prev.map(d => (d.id === id ? updated : d)));
    return updated;
  }, []);

  const createBrand = useCallback(async (name: string) => {
    const brand = await apiCreateBrand(name);
    setBrands(prev => sortBrands([...prev, brand]));
    return brand;
  }, []);

  const deleteBrand = useCallback(async (id: string) => {
    await apiDeleteBrand(id);
    setBrands(prev => prev.filter(b => b.id !== id));
  }, []);

  const registerShop = useCallback(async (input: ShopDetailsInput) => {
    const result = await apiRegisterShop(input);
    if (result.isNewRegistration) {
      logRegistrationCompleted();
    }
    setShop(result.shop);
    setSubscription(result.subscription);
    return result.shop;
  }, []);

  const updateShop = useCallback(async (input: ShopDetailsInput) => {
    const result = await apiUpdateShop(input);
    if (result.isNewRegistration) {
      logRegistrationCompleted();
    }
    setShop(result.shop);
    setSubscription(result.subscription);
    return result.shop;
  }, []);

  const startTrial = useCallback(async (planId: PlanId) => {
    const updated = await apiStartTrial(planId);
    setSubscription(updated);
    return updated;
  }, []);

  const cancelSubscription = useCallback(async () => {
    const updated = await apiCancelSubscription();
    setSubscription(updated);
    return updated;
  }, []);

  const value = useMemo<ShopDataState>(
    () => ({
      shop,
      devices,
      brands,
      subscription,
      loading,
      error,
      refetchAll: fetchAll,
      createDevice,
      updateDevice,
      markDeviceSold,
      createBrand,
      deleteBrand,
      registerShop,
      updateShop,
      startTrial,
      cancelSubscription,
    }),
    [
      shop,
      devices,
      brands,
      subscription,
      loading,
      error,
      fetchAll,
      createDevice,
      updateDevice,
      markDeviceSold,
      createBrand,
      deleteBrand,
      registerShop,
      updateShop,
      startTrial,
      cancelSubscription,
    ],
  );

  return <ShopDataContext.Provider value={value}>{children}</ShopDataContext.Provider>;
}

export function useShopData(): ShopDataState {
  const ctx = useContext(ShopDataContext);
  if (!ctx) {
    throw new Error('useShopData must be used within a ShopDataProvider');
  }
  return ctx;
}
