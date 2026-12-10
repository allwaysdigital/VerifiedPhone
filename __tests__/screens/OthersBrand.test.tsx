/**
 * @format
 */

import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AddPurchaseScreen from '../../src/screens/AddPurchaseScreen';
import AddBrandScreen from '../../src/screens/AddBrandScreen';
import { ShopDataContext } from '../../src/context/ShopDataContext';
import { createMockShopDataContext } from '../../test-utils/mockShopData';
import { createMockNavigation } from '../../test-utils/mockNavigation';

const BRANDS = [
  { id: '1', name: 'Samsung', custom: false, active: true },
  { id: '2', name: 'Others', custom: false, active: true },
];

function renderPurchase(params?: { newBrand?: string }) {
  const navigation = createMockNavigation();
  render(
    <ShopDataContext.Provider value={createMockShopDataContext({ brands: BRANDS })}>
      <AddPurchaseScreen navigation={navigation} route={{ key: 'AddPurchase', name: 'AddPurchase', params } as any} />
    </ShopDataContext.Provider>,
  );
  return { navigation };
}

function renderAddBrand(createBrand = jest.fn(async (name: string) => ({ id: '9', name, custom: true, active: true }))) {
  const navigation = createMockNavigation();
  render(
    <ShopDataContext.Provider value={createMockShopDataContext({ brands: BRANDS, createBrand })}>
      <AddBrandScreen
        navigation={navigation}
        route={{ key: 'AddBrand', name: 'AddBrand', params: { forPurchase: true } } as any}
      />
    </ShopDataContext.Provider>,
  );
  return { navigation, createBrand };
}

describe('Add Purchase: "Others" adds a new brand', () => {
  test('choosing "Others" opens Add Brand instead of selecting it', () => {
    const { navigation } = renderPurchase();
    fireEvent.press(screen.getByText('Select Brand'));
    fireEvent.press(screen.getByText('Others'));
    expect(navigation.navigate).toHaveBeenCalledWith('AddBrand', { forPurchase: true });
    expect(screen.getByText('Select Brand')).toBeTruthy();
  });

  test('a brand coming back from Add Brand is selected', () => {
    renderPurchase({ newBrand: 'Lava' });
    expect(screen.getByText('Lava')).toBeTruthy();
    expect(screen.queryByText('Select Brand')).toBeNull();
  });

  test('Add Brand saves the brand and returns it to Add Purchase', async () => {
    const { navigation, createBrand } = renderAddBrand();
    fireEvent.changeText(screen.getByPlaceholderText(/brand/i), 'Lava');
    fireEvent.press(screen.getAllByText('Add Brand').pop()!);
    await waitFor(() => expect(createBrand).toHaveBeenCalledWith('Lava'));
    expect(navigation.navigate).toHaveBeenCalledWith({
      name: 'AddPurchase',
      params: { newBrand: 'Lava' },
      merge: true,
    });
  });

  test('typing a brand that already exists just selects it', () => {
    const { navigation, createBrand } = renderAddBrand();
    fireEvent.changeText(screen.getByPlaceholderText(/brand/i), 'samsung');
    fireEvent.press(screen.getAllByText('Add Brand').pop()!);
    expect(createBrand).not.toHaveBeenCalled();
    expect(navigation.navigate).toHaveBeenCalledWith({
      name: 'AddPurchase',
      params: { newBrand: 'Samsung' },
      merge: true,
    });
  });
});
