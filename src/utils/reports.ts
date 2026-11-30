import { formatAmount, profitLossLabel } from './format';
import { niceYAxis } from './chart';
import { parseDMY } from './date';
import type { Device } from '../types/domain';
import type { DatePreset } from './dateRange';

export type Period = 'Daily' | 'Monthly' | 'Yearly';
export const PERIODS: Period[] = ['Daily', 'Monthly', 'Yearly'];

export type PeriodData = {
  purchaseLabel: string;
  purchaseValue: string;
  purchaseCaption: string;
  saleLabel: string;
  saleValue: string;
  saleCaption: string;
  netProfit: string;
  netProfitLabel: string;
  isNetLoss: boolean;
  chartTitle: string;
  categories: string[];
  yMax: number;
  yStep: number;
  purchase: number[];
  sale: number[];
  profit: number[];
};

const PERIOD_META: Record<
  Period,
  { purchaseLabel: string; saleLabel: string; chartTitle: string; bucketCount: number; formatValue: (n: number) => string }
> = {
  Daily: {
    purchaseLabel: 'Today Purchase',
    saleLabel: 'Today Sale',
    chartTitle: 'Last 7 Days Trend',
    bucketCount: 7,
    formatValue: formatAmount,
  },
  Monthly: {
    purchaseLabel: 'This Month Purchase',
    saleLabel: 'This Month Sale',
    chartTitle: 'Last 6 Months Trend',
    bucketCount: 6,
    formatValue: formatAmount,
  },
  Yearly: {
    purchaseLabel: 'This Year Purchase',
    saleLabel: 'This Year Sale',
    chartTitle: 'Last 5 Years Trend',
    bucketCount: 5,
    formatValue: formatAmount,
  },
};

export function buildPeriodData(period: Period, devices: Device[], now: Date = new Date()): PeriodData {
  const meta = PERIOD_META[period];
  let categories: string[];
  let bucketIndex: (date: Date) => number;

  if (period === 'Daily') {
    const days: Date[] = Array.from({ length: meta.bucketCount }, (_, i) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (meta.bucketCount - 1 - i));
      return d;
    });
    categories = days.map(d => d.toLocaleDateString('en-US', { weekday: 'short' }));
    bucketIndex = date => days.findIndex(d => d.toDateString() === date.toDateString());
  } else if (period === 'Monthly') {
    const months: Date[] = Array.from(
      { length: meta.bucketCount },
      (_, i) => new Date(now.getFullYear(), now.getMonth() - (meta.bucketCount - 1 - i), 1),
    );
    categories = months.map(d => d.toLocaleDateString('en-US', { month: 'short' }));
    bucketIndex = date =>
      months.findIndex(d => d.getFullYear() === date.getFullYear() && d.getMonth() === date.getMonth());
  } else {
    const years: number[] = Array.from(
      { length: meta.bucketCount },
      (_, i) => now.getFullYear() - (meta.bucketCount - 1 - i),
    );
    categories = years.map(String);
    bucketIndex = date => years.indexOf(date.getFullYear());
  }

  const purchase = new Array(categories.length).fill(0);
  const sale = new Array(categories.length).fill(0);
  const profit = new Array(categories.length).fill(0);
  const purchaseCounts = new Array(categories.length).fill(0);
  const saleCounts = new Array(categories.length).fill(0);

  devices.forEach(device => {
    const purchaseDate = parseDMY(device.purchaseDate);
    if (purchaseDate) {
      const idx = bucketIndex(purchaseDate);
      if (idx >= 0) {
        purchase[idx] += device.purchasePrice;
        purchaseCounts[idx] += 1;
      }
    }
    if (device.status === 'Sold') {
      const saleDate = parseDMY(device.saleDate);
      if (saleDate) {
        const idx = bucketIndex(saleDate);
        if (idx >= 0) {
          sale[idx] += device.salePrice ?? 0;
          profit[idx] += device.profit;
          saleCounts[idx] += 1;
        }
      }
    }
  });

  // The cards show only the current period — today, this month or this
  // year, the chart's last bar — not every bar in the chart added up (VP-18).
  const current = categories.length - 1;
  const purchaseTotal = purchase[current];
  const saleTotal = sale[current];
  const profitTotal = profit[current];
  const purchaseCount = purchaseCounts[current];
  const saleCount = saleCounts[current];
  const { yMax, yStep } = niceYAxis(Math.max(...purchase, ...sale, ...profit, 0));

  return {
    purchaseLabel: meta.purchaseLabel,
    purchaseValue: meta.formatValue(purchaseTotal),
    purchaseCaption: `${purchaseCount} device${purchaseCount === 1 ? '' : 's'}`,
    saleLabel: meta.saleLabel,
    saleValue: meta.formatValue(saleTotal),
    saleCaption: `${saleCount} device${saleCount === 1 ? '' : 's'}`,
    netProfit: meta.formatValue(Math.abs(profitTotal)),
    netProfitLabel: profitLossLabel(profitTotal, 'Net'),
    isNetLoss: profitTotal < 0,
    chartTitle: meta.chartTitle,
    categories,
    yMax,
    yStep,
    purchase,
    sale,
    profit,
  };
}

// The history list each card opens, filtered to the same period (VP-19).
export const PERIOD_DATE_PRESET: Record<Period, DatePreset> = {
  Daily: 'Today',
  Monthly: 'This Month',
  Yearly: 'This Year',
};
