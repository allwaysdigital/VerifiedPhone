/**
 * @format
 */

import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import BrandsScreen from '../../src/screens/BrandsScreen';
import { ShopDataContext } from '../../src/context/ShopDataContext';
import { createMockShopDataContext } from '../../test-utils/mockShopData';
import { createMockNavigation } from '../../test-utils/mockNavigation';
import { selectableBrands, sortBrands } from '../../src/utils/brands';

const BRANDS = sortBrands([
  { id: '1', name: 'Samsung', custom: false },
  { id: '2', name: 'Others', custom: false },
  { id: '3', name: 'Lava', custom: true },
  { id: '4', name: 'Apple', custom: false },
  { id: '5', name: 'Itel', custom: true },
]);

function renderScreen() {
  const shopData = createMockShopDataContext({
    brands: BRANDS,
    deleteBrand: jest.fn().mockResolvedValue(undefined),
  });
  render(
    <ShopDataContext.Provider value={shopData}>
      <BrandsScreen navigation={createMockNavigation()} route={{} as any} />
    </ShopDataContext.Provider>,
  );
  return { shopData };
}

describe('Brand order', () => {
  test('defaults first, then the dealer’s own brands, then "Others" last', () => {
    expect(BRANDS.map(b => b.name)).toEqual(['Apple', 'Samsung', 'Itel', 'Lava', 'Others']);
  });

  test('the screen lists them in that order', () => {
    renderScreen();
    const shown = screen.getAllByText(/^(Apple|Samsung|Itel|Lava|Others)$/).map(n => n.props.children);
    expect(shown).toEqual(['Apple', 'Samsung', 'Itel', 'Lava', 'Others']);
  });
});

describe('Dealers can remove brands they added', () => {
  test('only their own brands have a remove button', () => {
    renderScreen();
    expect(screen.getByLabelText('Remove Lava')).toBeTruthy();
    expect(screen.getByLabelText('Remove Itel')).toBeTruthy();
    ['Apple', 'Samsung', 'Others'].forEach(name =>
      expect(screen.queryByLabelText(`Remove ${name}`)).toBeNull(),
    );
  });

  test('asks first, then removes the brand', async () => {
    const alert = jest.spyOn(Alert, 'alert');
    const { shopData } = renderScreen();
    fireEvent.press(screen.getByLabelText('Remove Lava'));
    expect(alert).toHaveBeenCalledWith('Remove Lava?', expect.stringContaining('not changed'), expect.any(Array));
    expect(shopData.deleteBrand).not.toHaveBeenCalled();

    const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    buttons.find(b => b.text === 'Remove')!.onPress!();
    await waitFor(() => expect(shopData.deleteBrand).toHaveBeenCalledWith('3'));
  });

  test('Cancel removes nothing', () => {
    const alert = jest.spyOn(Alert, 'alert');
    const { shopData } = renderScreen();
    fireEvent.press(screen.getByLabelText('Remove Itel'));
    const buttons = alert.mock.calls[alert.mock.calls.length - 1][2] as { text: string; onPress?: () => void }[];
    buttons.find(b => b.text === 'Cancel')?.onPress?.();
    expect(shopData.deleteBrand).not.toHaveBeenCalled();
  });
});

describe('Brands the admin deactivated', () => {
  const withDisabled = sortBrands([
    { id: '1', name: 'Apple', custom: false, active: true },
    { id: '3', name: 'Lava', custom: true, active: false },
    { id: '5', name: 'Itel', custom: true, active: true },
  ]);

  test('are left out of the purchase brand list', () => {
    expect(selectableBrands(withDisabled).map(b => b.name)).toEqual(['Apple', 'Itel']);
  });

  test('show as "Disabled by admin" in Manage Brands', () => {
    render(
      <ShopDataContext.Provider value={createMockShopDataContext({ brands: withDisabled })}>
        <BrandsScreen navigation={createMockNavigation()} route={{} as any} />
      </ShopDataContext.Provider>,
    );
    expect(screen.getAllByText('Disabled by admin')).toHaveLength(1);
    expect(screen.getByLabelText('Remove Lava')).toBeTruthy();
  });
});
