/**
 * @format
 */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import TransactionListScreen from '../../src/screens/TransactionListScreen';
import { ShopDataContext } from '../../src/context/ShopDataContext';
import { createMockShopDataContext } from '../../test-utils/mockShopData';
import { createMockNavigation } from '../../test-utils/mockNavigation';
import { makeDevice } from '../../test-utils/mockDevice';

const dmy = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
const today = new Date();
const longAgo = new Date(today.getFullYear() - 2, 0, 15);

const DEVICES = [
  makeDevice({
    id: 'today',
    brand: 'Samsung',
    model: 'TEST Galaxy M31',
    purchaseDate: dmy(today),
    purchasePrice: 9000,
  }),
  makeDevice({
    id: 'old',
    brand: 'Apple',
    model: 'iPhone 13',
    imei1: '111111111111111',
    purchaseDate: dmy(longAgo),
    purchasePrice: 18000,
  }),
];

function renderList(params?: { datePreset?: 'Today' | 'All Time' | 'This Year' }) {
  render(
    <ShopDataContext.Provider value={createMockShopDataContext({ devices: DEVICES })}>
      <TransactionListScreen
        navigation={createMockNavigation()}
        route={{ key: 'PurchaseList', name: 'PurchaseList', params } as any}
      />
    </ShopDataContext.Provider>,
  );
}

describe('VP-19 · history header matches the filtered list', () => {
  test('QA case: "Today" shows ₹9,000 · 1 device, not the all-time ₹27,000 · 2', () => {
    renderList();
    // Once in the header and once in the row below it.
    expect(screen.getAllByText('₹9,000')).toHaveLength(2);
    expect(screen.getByText('1 device purchased')).toBeTruthy();
    expect(screen.queryByText('₹27,000')).toBeNull();
  });

  test('"All Time" totals every purchase', () => {
    renderList();
    fireEvent.press(screen.getByText('All Time'));
    expect(screen.getByText('₹27,000')).toBeTruthy();
    expect(screen.getByText('2 devices purchased')).toBeTruthy();
  });

  test('the header follows the search too', () => {
    renderList({ datePreset: 'All Time' });
    fireEvent.changeText(screen.getByPlaceholderText(/Search by/), 'iPhone');
    expect(screen.getAllByText('₹18,000').length).toBeGreaterThan(0);
    expect(screen.getByText('1 device purchased')).toBeTruthy();
  });

  test('an empty period says so, instead of "No matches for your search"', () => {
    render(
      <ShopDataContext.Provider value={createMockShopDataContext({ devices: [DEVICES[1]] })}>
        <TransactionListScreen
          navigation={createMockNavigation()}
          route={{ key: 'PurchaseList', name: 'PurchaseList' } as any}
        />
      </ShopDataContext.Provider>,
    );
    expect(screen.getByText('Nothing recorded in this period')).toBeTruthy();
    expect(screen.getByText('₹0')).toBeTruthy();
    expect(screen.queryByText('No matches for your search')).toBeNull();
  });
});
