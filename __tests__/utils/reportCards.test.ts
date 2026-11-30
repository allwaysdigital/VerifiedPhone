import { buildPeriodData, PERIOD_DATE_PRESET } from '../../src/utils/reports';
import { makeDevice, makeSoldDevice } from '../../test-utils/mockDevice';

// The QA case: on 30 Nov 2026 the shop has an iPhone 13 bought (and sold) in
// October and a Galaxy M31 bought on 30 Nov and sold the same day.
const NOW = new Date(2026, 10, 30, 18, 0); // 30 Nov 2026, local time
const october = makeSoldDevice({
  id: 'iphone',
  purchaseDate: '21/10/2026',
  purchasePrice: 18000,
  saleDate: '25/10/2026',
  salePrice: 24600,
  profit: 6600,
});
const november = makeSoldDevice({
  id: 'm31',
  purchaseDate: '30/11/2026',
  purchasePrice: 9000,
  saleDate: '30/11/2026',
  salePrice: 10500,
  profit: 1500,
});

describe('VP-18 · report cards show only the current period', () => {
  test('Monthly "This Month" cards count November only', () => {
    const data = buildPeriodData('Monthly', [october, november], NOW);
    expect(data.purchaseValue).toBe('₹9,000');
    expect(data.purchaseCaption).toBe('1 device');
    expect(data.saleValue).toBe('₹10,500');
    expect(data.saleCaption).toBe('1 device');
    expect(data.netProfit).toBe('₹1,500');
  });

  test('the chart still shows both months', () => {
    const data = buildPeriodData('Monthly', [october, november], NOW);
    expect(data.categories.slice(-2)).toEqual(['Oct', 'Nov']);
    expect(data.purchase.slice(-2)).toEqual([18000, 9000]);
  });

  test('Daily cards count today only and are labelled "Today"', () => {
    const yesterday = makeDevice({ id: 'y', purchaseDate: '29/11/2026', purchasePrice: 5000 });
    const data = buildPeriodData('Daily', [yesterday, november], NOW);
    expect(data.purchaseLabel).toBe('Today Purchase');
    expect(data.saleLabel).toBe('Today Sale');
    expect(data.purchaseValue).toBe('₹9,000');
    expect(data.purchaseCaption).toBe('1 device');
  });

  test('Yearly cards count this year only', () => {
    const lastYear = makeSoldDevice({
      id: 'old',
      purchaseDate: '10/12/2025',
      purchasePrice: 7000,
      saleDate: '20/12/2025',
      salePrice: 8000,
      profit: 1000,
    });
    const data = buildPeriodData('Yearly', [lastYear, october, november], NOW);
    expect(data.purchaseValue).toBe('₹27,000');
    expect(data.purchaseCaption).toBe('2 devices');
    expect(data.netProfit).toBe('₹8,100');
  });

  test('each card opens the history list on the same period', () => {
    expect(PERIOD_DATE_PRESET).toEqual({ Daily: 'Today', Monthly: 'This Month', Yearly: 'This Year' });
  });
});
