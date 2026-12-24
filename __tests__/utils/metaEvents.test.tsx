import React from 'react';
import { Platform } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ShopDataProvider, useShopData } from '../../src/context/ShopDataContext';
import { request, requestForm } from '../../src/api/client';
import type { DeviceCreateInput, MarkDeviceSoldInput } from '../../src/api/devices';

const mockLogEvent = jest.fn();

jest.mock('react-native-fbsdk-next', () => ({
  AppEventsLogger: {
    logEvent: (...args: unknown[]) => mockLogEvent(...args),
    AppEvents: {
      CompletedRegistration: 'fb_mobile_complete_registration',
      Subscribe: 'Subscribe',
    },
    AppEventParams: {
      RegistrationMethod: 'fb_registration_method',
      OrderId: 'fb_order_id',
      Currency: 'fb_currency',
    },
  },
}));

let mockSignedIn = false;
jest.mock('../../src/auth/session', () => ({
  subscribeToAuthState: (callback: (signedIn: boolean) => void) => {
    callback(mockSignedIn);
    return () => {};
  },
}));

jest.mock('../../src/api/client', () => ({
  request: jest.fn(),
  requestForm: jest.fn(),
  imageFieldToFormFile: () => null,
}));

const mockRequest = request as jest.Mock;
const mockRequestForm = requestForm as jest.Mock;

const shopDetails = {
  shopName: 'Secret Shop',
  gstNumber: '24AAAAA0000A1Z5',
  address: 'Ring Road',
  contactNumber: '9000000001',
};
const rawShop = { id: 's1', ...shopDetails, logoUrl: null, subscription: { status: 'trial' } };
const rawDevice = {
  id: 'd1',
  brand: 'Samsung',
  model: 'S24',
  imei1: '123456789012345',
  purchasePrice: 10000,
  salePrice: 12000,
  sellerName: 'Test Seller',
  purchasedAt: '2026-12-01T00:00:00Z',
};

const render = async () => {
  const view = renderHook(() => useShopData(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <ShopDataProvider>{children}</ShopDataProvider>
    ),
  });
  await waitFor(() => expect(view.result.current.loading).toBe(false));
  return view.result;
};

// Answers the launch requests, and hands out each claimable event once.
const serve = (status: string, events: unknown[] = []) => {
  mockRequest.mockImplementation(async (path: string) => {
    if (path === '/api/shops/me') {
      return { ...rawShop, subscription: { status } };
    }
    if (path === '/api/subscription/subscribe-event/claim') {
      return { event: events.shift() ?? null };
    }
    return [];
  });
};

const originalOS = Platform.OS;
beforeEach(() => {
  jest.clearAllMocks();
  mockSignedIn = false;
  Platform.OS = 'android';
});
afterAll(() => {
  Platform.OS = originalOS;
});

test.each(['registerShop', 'updateShop'] as const)(
  '%s reports registration only when the server says the account is new',
  async method => {
    const result = await render();
    mockRequestForm.mockResolvedValueOnce({ ...rawShop, isNewRegistration: true });
    await act(async () => {
      await result.current[method](shopDetails);
    });
    expect(mockLogEvent.mock.calls).toEqual([
      ['fb_mobile_complete_registration', { fb_registration_method: 'phone' }],
    ]);

    mockRequestForm.mockResolvedValueOnce({ ...rawShop, isNewRegistration: false });
    await act(async () => {
      await result.current[method](shopDetails);
    });
    expect(mockLogEvent).toHaveBeenCalledTimes(1);
  },
);

test('first purchase and first sale are sent once, by name only', async () => {
  const result = await render();
  for (const first of [true, false]) {
    mockRequestForm.mockResolvedValueOnce({ ...rawDevice, isFirstPurchase: first });
    await act(async () => {
      await result.current.createDevice({} as DeviceCreateInput);
    });
    mockRequestForm.mockResolvedValueOnce({ ...rawDevice, isFirstSale: first });
    await act(async () => {
      await result.current.markDeviceSold('d1', {} as MarkDeviceSoldInput);
    });
  }
  expect(mockLogEvent.mock.calls).toEqual([['FirstPhoneAdded'], ['FirstSaleCompleted']]);
});

test('a failed save sends nothing', async () => {
  const result = await render();
  mockRequestForm.mockRejectedValueOnce(new Error('offline'));
  await act(async () => {
    await expect(result.current.createDevice({} as DeviceCreateInput)).rejects.toThrow('offline');
  });
  expect(mockLogEvent).not.toHaveBeenCalled();
});

test('the first subscription is sent once, in rupees, with the internal order ID', async () => {
  mockSignedIn = true;
  serve('active', [{ orderId: 'order1', planId: 'yearly', amount: 1999 }]);
  const result = await render();
  await waitFor(() => expect(mockLogEvent).toHaveBeenCalledTimes(1));
  await act(async () => {
    await result.current.refetchAll();
  });
  expect(mockLogEvent.mock.calls).toEqual([
    ['Subscribe', 1999, { plan: 'yearly', fb_order_id: 'order1', fb_currency: 'INR' }],
  ]);
});

test('a shop on trial never asks for a subscription event', async () => {
  mockSignedIn = true;
  serve('trial');
  await render();
  expect(mockRequest).not.toHaveBeenCalledWith(
    '/api/subscription/subscribe-event/claim',
    expect.anything(),
  );
});

test('a broken SDK does not break saving, and iOS sends nothing', async () => {
  const result = await render();
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockLogEvent.mockImplementationOnce(() => {
    throw new Error('native module missing');
  });
  mockRequestForm.mockResolvedValue({ ...rawDevice, isFirstPurchase: true });
  await act(async () => {
    expect((await result.current.createDevice({} as DeviceCreateInput)).id).toBe('d1');
  });
  expect(warn).toHaveBeenCalledTimes(1);
  warn.mockRestore();

  mockLogEvent.mockClear();
  Platform.OS = 'ios';
  await act(async () => {
    await result.current.createDevice({} as DeviceCreateInput);
  });
  expect(mockLogEvent).not.toHaveBeenCalled();
});
