/**
 * @format
 */

import React from 'react';
import { Alert, TextInput } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import SettingsScreen from '../../src/screens/SettingsScreen';
import { ShopDataContext } from '../../src/context/ShopDataContext';
import { createMockShopDataContext } from '../../test-utils/mockShopData';
import { createMockNavigation } from '../../test-utils/mockNavigation';

jest.mock('../../src/auth/session', () => ({
  ...jest.requireActual('../../src/auth/session'),
  logout: jest.fn().mockResolvedValue(undefined),
}));

// Field order as rendered: Shop Name, GST Number, Address, Contact Number
function getFields() {
  const inputs = screen.UNSAFE_getAllByType(TextInput);
  return {
    shopName: inputs[0],
    gstNumber: inputs[1],
    address: inputs[2],
    contactNumber: inputs[3],
  };
}

function renderScreen(shopDataOverrides: Parameters<typeof createMockShopDataContext>[0] = {}) {
  const navigation = createMockNavigation();
  const shopData = createMockShopDataContext({
    shop: {
      id: 'shop-1',
      shopName: 'Mobile Hub',
      gstNumber: '27AABCU9603R1ZM',
      address: '',
      contactNumber: '9876543210',
      logoUrl: null,
      profileCompleted: true,
    },
    subscription: {
      status: 'trial',
      planId: 'monthly',
      trialEndsAt: null,
      expiredOn: null,
      renewsOn: null,
      paymentMethod: 'UPI (ending 1234)',
    },
    updateShop: jest.fn().mockResolvedValue(undefined),
    ...shopDataOverrides,
  });
  render(
    <ShopDataContext.Provider value={shopData}>
      <SettingsScreen navigation={navigation} route={{} as any} />
    </ShopDataContext.Provider>,
  );
  return { navigation, shopData };
}

describe('SettingsScreen shop details form', () => {
  test('shows the shop name as an editable field, prefilled from shop data', () => {
    renderScreen();

    const { shopName } = getFields();
    expect(shopName.props.value).toBe('Mobile Hub');
    expect(screen.UNSAFE_getAllByType(TextInput)).toHaveLength(4);
  });

  test('saves an edited shop name', async () => {
    const { shopData } = renderScreen();
    const { shopName, address } = getFields();

    fireEvent.changeText(shopName, 'New Shop Name');
    fireEvent.changeText(address, '123 Main Street');
    fireEvent.press(screen.getByText('Save Shop Details'));

    await waitFor(() =>
      expect(shopData.updateShop).toHaveBeenCalledWith(
        expect.objectContaining({ shopName: 'New Shop Name' }),
      ),
    );
  });

  test('requires an address before saving', () => {
    renderScreen();

    fireEvent.press(screen.getByText('Save Shop Details'));

    expect(screen.getByText('This field is required')).toBeTruthy();
  });

  test('saves even a badly formatted GST number — the field is unvalidated', async () => {
    const { shopData } = renderScreen();
    const { gstNumber, address } = getFields();

    fireEvent.changeText(gstNumber, 'BADGST123');
    fireEvent.changeText(address, '123 Main Street');
    fireEvent.press(screen.getByText('Save Shop Details'));

    await waitFor(() =>
      expect(shopData.updateShop).toHaveBeenCalledWith(
        expect.objectContaining({ gstNumber: 'BADGST123' }),
      ),
    );
    expect(screen.queryByText(/Enter a valid GST number/)).toBeNull();
  });

  test('accepts a fully valid form and saves it', async () => {
    const { shopData } = renderScreen();
    const { address } = getFields();

    fireEvent.changeText(address, '123 Main Street, Mumbai');
    fireEvent.press(screen.getByText('Save Shop Details'));

    expect(screen.queryByText('This field is required')).toBeNull();
    expect(
      screen.queryByText('Enter a valid GST number (e.g., 27AABCU9603R1ZM)'),
    ).toBeNull();
    await waitFor(() =>
      expect(shopData.updateShop).toHaveBeenCalledWith(
        expect.objectContaining({ address: '123 Main Street, Mumbai' }),
      ),
    );
  });
});

describe('Delete Account (App Store requirement)', () => {
  afterEach(() => jest.restoreAllMocks());

  test('asks twice, then deletes the account and logs out', async () => {
    const shopApi = jest.requireActual('../../src/api/shop');
    const del = jest.spyOn(shopApi, 'deleteMyAccount').mockResolvedValue(undefined);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { navigation } = renderScreen();

    fireEvent.press(screen.getByText('Delete Account'));
    expect(alert.mock.calls[0][0]).toBe('Delete your account?');
    expect(del).not.toHaveBeenCalled();

    const first = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    first.find(b => b.text === 'Continue')!.onPress!();
    expect(alert.mock.calls[1][0]).toBe('Are you sure?');
    expect(del).not.toHaveBeenCalled();

    const second = alert.mock.calls[1][2] as { text: string; onPress?: () => void }[];
    second.find(b => b.text === 'Delete Account')!.onPress!();
    await waitFor(() => expect(del).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(navigation.reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: 'Login' }] }),
    );
  });

  test('Cancel deletes nothing', () => {
    const shopApi = jest.requireActual('../../src/api/shop');
    const del = jest.spyOn(shopApi, 'deleteMyAccount').mockResolvedValue(undefined);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    renderScreen();
    fireEvent.press(screen.getByText('Delete Account'));
    const first = alert.mock.calls[alert.mock.calls.length - 1][2] as { text: string; onPress?: () => void }[];
    first.find(b => b.text === 'Cancel')?.onPress?.();
    expect(del).not.toHaveBeenCalled();
  });
});
