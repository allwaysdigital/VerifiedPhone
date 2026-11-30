import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { useScreenStatusBar } from '../hooks/useScreenStatusBar';
import { useShopData } from '../context/ShopDataContext';
import { formatAxisValue } from '../utils/format';
import { PERIODS, PERIOD_DATE_PRESET, buildPeriodData, type Period } from '../utils/reports';
import BarChart, { ChartSeries } from '../components/BarChart';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Reports'>,
  NativeStackScreenProps<RootStackParamList>
>;

export default function ReportsScreen({ navigation }: Props) {
  useScreenStatusBar('dark-content', colors.white);
  const { devices } = useShopData();
  const [period, setPeriod] = useState<Period>('Daily');
  const data = useMemo(() => buildPeriodData(period, devices), [period, devices]);

  const series: ChartSeries[] = [
    { name: 'Purchase', color: colors.blue, values: data.purchase },
    { name: 'Sale', color: colors.greenDark, values: data.sale },
    { name: 'Profit', color: colors.primary, values: data.profit },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.header}>Reports & Analytics</Text>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.segmentedControl}>
          {PERIODS.map(p => {
            const active = p === period;
            return (
              <TouchableOpacity
                key={p}
                style={[styles.segment, active && styles.segmentActive]}
                onPress={() => setPeriod(p)}>
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {p}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.statsRow}>
          <TouchableOpacity
            style={styles.statCard}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('PurchaseList', { datePreset: PERIOD_DATE_PRESET[period] })}>
            <View style={styles.statCardHeader}>
              <Text style={styles.statLabel}>{data.purchaseLabel}</Text>
              {data.purchaseCaption ? (
                <Text style={[styles.statIcon, { color: colors.blue }]}>↗</Text>
              ) : null}
            </View>
            <Text style={[styles.statValue, { color: colors.blue }]}>
              {data.purchaseValue}
            </Text>
            {data.purchaseCaption ? (
              <Text style={styles.statCaption}>{data.purchaseCaption}</Text>
            ) : null}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.statCard}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('SaleList', { datePreset: PERIOD_DATE_PRESET[period] })}>
            <View style={styles.statCardHeader}>
              <Text style={styles.statLabel}>{data.saleLabel}</Text>
              {data.saleCaption ? (
                <Text style={[styles.statIcon, { color: colors.greenDark }]}>$</Text>
              ) : null}
            </View>
            <Text style={[styles.statValue, { color: colors.greenDark }]}>
              {data.saleValue}
            </Text>
            {data.saleCaption ? (
              <Text style={styles.statCaption}>{data.saleCaption}</Text>
            ) : null}
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.netProfitCard}
          activeOpacity={0.7}
          onPress={() => navigation.navigate('ProfitList', { datePreset: PERIOD_DATE_PRESET[period] })}>
          <View style={styles.netProfitHeader}>
            <Text style={styles.statLabel}>{data.netProfitLabel}</Text>
            <Text style={[styles.statIcon, { color: data.isNetLoss ? colors.danger : colors.greenDark }]}>
              {data.isNetLoss ? '↘' : '↗'}
            </Text>
          </View>
          <Text
            style={[styles.netProfitValue, data.isNetLoss ? { color: colors.danger } : null]}>
            {data.netProfit}
          </Text>
        </TouchableOpacity>

        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>{data.chartTitle}</Text>
          <BarChart
            categories={data.categories}
            series={series}
            yMax={data.yMax}
            yStep={data.yStep}
            formatTick={formatAxisValue}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 16,
    color: colors.text,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.inputBg,
    borderRadius: 24,
    padding: 4,
    marginBottom: 16,
  },
  segment: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: colors.white,
    shadowColor: colors.black,
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
    elevation: 2,
  },
  segmentText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textMuted,
  },
  segmentTextActive: {
    color: colors.text,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#eee',
    padding: 16,
  },
  statCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 6,
  },
  statLabel: {
    flex: 1,
    fontSize: 15,
    color: colors.textMuted,
  },
  statIcon: {
    flexShrink: 0,
    fontSize: 18,
    fontWeight: '700',
  },
  statValue: {
    fontSize: 26,
    fontWeight: '700',
    marginTop: 10,
  },
  statCaption: {
    fontSize: 13,
    color: colors.textFaint,
    marginTop: 4,
  },
  netProfitCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#eee',
    padding: 16,
    marginBottom: 16,
  },
  netProfitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 6,
  },
  netProfitValue: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 10,
  },
  chartCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#eee',
    padding: 16,
  },
  chartTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 16,
  },
});
