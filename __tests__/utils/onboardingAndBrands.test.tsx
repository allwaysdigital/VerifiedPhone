/**
 * @format
 */

import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import OnboardingScreen from '../../src/screens/OnboardingScreen';
import { createMockNavigation } from '../../test-utils/mockNavigation';
import {
  DEFAULT_BRAND_NAMES,
  isDefaultBrand,
  planLegacyBrandMove,
} from '../../server/src/utils/brandCatalog';

describe('VP-06 · onboarding makes no IMEI claim', () => {
  test('slide 2 says "Professional Invoice Banao" with no IMEI verify promise', () => {
    render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}>
        <OnboardingScreen navigation={createMockNavigation()} route={{} as any} />
      </SafeAreaProvider>,
    );
    expect(screen.getByText(/Purane Phones Becho/)).toBeTruthy();
    expect(screen.queryByText(/IMEI/)).toBeNull();
  });
});

describe('VP-13 · brand catalog', () => {
  test('the default list has no "Test Brand" and spells Vivo normally', () => {
    expect(DEFAULT_BRAND_NAMES).not.toContain('Test Brand');
    expect(DEFAULT_BRAND_NAMES).toContain('Vivo');
    expect(DEFAULT_BRAND_NAMES).not.toContain('VIVO');
    expect(isDefaultBrand('test brand')).toBe(false);
    expect(isDefaultBrand(' VIVO ')).toBe(true);
  });

  test('keeps the brands every shop sees today (Motorola, Nokia, Sony)', () => {
    expect(DEFAULT_BRAND_NAMES).toEqual(expect.arrayContaining(['Motorola', 'Nokia', 'Sony']));
  });
});

describe('Brands added by a dealer belong to that shop only', () => {
  const usage: Record<string, string[]> = {
    'test brand': [],
    lava: ['shopA', 'shopB', 'shopA'],
  };
  const plan = planLegacyBrandMove(
    [
      { id: 'b1', name: 'Test Brand', nameLower: 'test brand' },
      { id: 'b2', name: 'Lava', nameLower: 'lava' },
      { id: 'b3', name: 'VIVO', nameLower: 'vivo' },
    ],
    nameLower => usage[nameLower] ?? [],
  );

  test('a shared custom brand nobody used ("Test Brand") is removed for everyone', () => {
    expect(plan.deleteIds).toContain('b1');
    expect(plan.create.find(b => b.nameLower === 'test brand')).toBeUndefined();
  });

  test('a shared custom brand moves to each shop that has phones under it, once', () => {
    expect(plan.create).toEqual([
      { shopId: 'shopA', name: 'Lava', nameLower: 'lava' },
      { shopId: 'shopB', name: 'Lava', nameLower: 'lava' },
    ]);
    expect(plan.deleteIds).toContain('b2');
  });

  test('default brands are never moved or deleted', () => {
    expect(plan.deleteIds).not.toContain('b3');
  });
});
