import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { useScreenStatusBar } from '../hooks/useScreenStatusBar';
import { useShopData } from '../context/ShopDataContext';
import { formatINR, profitLossLabel } from '../utils/format';
import { isDateInRange } from '../utils/dateRange';
import { useDateRangeFilter } from '../hooks/useDateRangeFilter';
import DateRangeFilter from '../components/DateRangeFilter';
import {
  TRANSACTION_MODE_META,
  matchesTransactionQuery,
  selectTransactionDevices,
  transactionDateField,
  type TransactionMode,
} from '../utils/transactions';
import type { Device } from '../types/domain';
import BackButton from '../components/BackButton';
import EmptyState from '../components/EmptyState';
import InvoiceIcon from '../assets/icons/invoice_icon.svg';

type Props = NativeStackScreenProps<RootStackParamList, 'PurchaseList' | 'SaleList' | 'ProfitList'>;

const MODE_BY_ROUTE: Record<string, TransactionMode> = {
  PurchaseList: 'purchase',
  SaleList: 'sale',
  ProfitList: 'profit',
};

function TransactionRow({
  mode,
  device,
  onPress,
}: {
  mode: TransactionMode;
  device: Device;
  onPress: () => void;
}) {
  const amount =
    mode === 'purchase'
      ? { text: formatINR(device.purchasePrice), color: colors.text }
      : mode === 'sale'
      ? { text: formatINR(device.salePrice ?? 0), color: colors.greenDark }
      : {
          text: `${device.profit >= 0 ? '+' : '-'}${formatINR(Math.abs(device.profit))}`,
          color: device.profit >= 0 ? colors.greenDark : colors.danger,
        };

  const meta =
    mode === 'purchase'
      ? `Purchased ${device.purchaseDate || '—'} • ${device.sellerName}`
      : mode === 'sale'
      ? `Sold ${device.saleDate || '—'} • ${device.buyerName || 'Buyer not recorded'}`
      : `${device.profitPercent}% margin • Sold ${device.saleDate || '—'}`;

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.rowTopLine}>
        <Text style={styles.rowModel} numberOfLines={1}>
          {device.brand} {device.model}
        </Text>
        <Text style={[styles.rowAmount, { color: amount.color }]}>{amount.text}</Text>
      </View>
      <Text style={styles.rowMeta} numberOfLines={1}>
        {meta}
      </Text>
    </TouchableOpacity>
  );
}

export default function TransactionListScreen({ navigation, route }: Props) {
  useScreenStatusBar('dark-content', colors.white);
  const { devices } = useShopData();
  const [query, setQuery] = useState('');
  // Opens on the period the dealer came from (a Reports card passes This
  // Month / This Year); otherwise today's business.
  const dateFilter = useDateRangeFilter({ datePreset: route.params?.datePreset ?? 'Today' });

  const mode = MODE_BY_ROUTE[route.name];
  const meta = TRANSACTION_MODE_META[mode];

  const scoped = useMemo(() => selectTransactionDevices(mode, devices), [mode, devices]);
  const filtered = useMemo(
    () =>
      scoped
        .filter(d => matchesTransactionQuery(d, query))
        .filter(d =>
          isDateInRange(transactionDateField(mode, d), dateFilter.datePreset, dateFilter.customRange),
        ),
    [scoped, query, mode, dateFilter.datePreset, dateFilter.customRange],
  );
  // The header totals exactly the rows listed below it, after the date filter
  // and search (VP-19).
  const summaryTotal = useMemo(() => meta.summaryValue(filtered), [meta, filtered]);
  // A dealer can sell below what they paid — "Total Profit" reading
  // negative would be confusing, so Profit Overview relabels itself
  // "Total Loss" when the period nets out that way.
  const summaryLabel = mode === 'profit' ? profitLossLabel(summaryTotal) : meta.summaryLabel;
  const accentColor = mode === 'profit' && summaryTotal < 0 ? colors.danger : meta.accent;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.headerRow}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>{meta.title}</Text>
        <TouchableOpacity
          style={[styles.reportButton, { borderColor: accentColor }]}
          onPress={() =>
            navigation.navigate('TransactionReportPreview', {
              mode,
              query,
              datePreset: dateFilter.datePreset,
              customStartIso: dateFilter.customRange.startIso ?? undefined,
              customEndIso: dateFilter.customRange.endIso ?? undefined,
            })
          }>
          <InvoiceIcon width={16} height={16} color={accentColor} />
          <Text style={[styles.reportButtonText, { color: accentColor }]}>Report</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.summaryCard, { backgroundColor: accentColor }]}>
        <Text style={styles.summaryLabel}>{summaryLabel}</Text>
        <Text style={styles.summaryValue}>{formatINR(Math.abs(summaryTotal))}</Text>
        <Text style={styles.summaryCaption}>{meta.summaryCaption(filtered.length)}</Text>
      </View>

      <Text style={styles.dateRangeTitle}>Date Range</Text>
      <View style={styles.dateRangeWrap}>
        <DateRangeFilter state={dateFilter} />
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder={meta.searchPlaceholder}
        placeholderTextColor={colors.textDisabled}
        value={query}
        onChangeText={setQuery}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {filtered.length === 0 ? (
          <EmptyState
            message={
              scoped.length === 0
                ? meta.emptyMessage
                : query.trim()
                ? 'No matches for your search'
                : 'Nothing recorded in this period'
            }
          />
        ) : (
          <View style={styles.listCard}>
            {filtered.map((device, index) => (
              <React.Fragment key={device.id}>
                {index > 0 ? <View style={styles.divider} /> : null}
                <TransactionRow
                  mode={mode}
                  device={device}
                  onPress={() =>
                    mode === 'sale'
                      ? navigation.navigate('InvoicePreview', {
                          deviceId: device.id,
                          customerName: device.buyerName ?? '',
                          customerMobile: device.buyerMobile ?? '',
                          customerAddress: device.buyerAddress ?? '',
                          salePrice: device.salePrice ?? device.expectedSalePrice,
                          warrantyPeriod: device.warrantyPeriod ?? '',
                        })
                      : navigation.navigate('DeviceDetails', { deviceId: device.id })
                  }
                />
              </React.Fragment>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  reportButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  summaryCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 20,
  },
  dateRangeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  dateRangeWrap: {
    marginHorizontal: 16,
  },
  summaryLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
  },
  summaryValue: {
    fontSize: 30,
    fontWeight: '700',
    color: colors.white,
    marginTop: 6,
  },
  summaryCaption: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
  },
  searchInput: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: colors.inputBg,
    borderRadius: 10,
    height: 44,
    paddingHorizontal: 14,
    fontSize: 14,
    color: colors.text,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },
  listCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    shadowColor: colors.black,
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  rowModel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  rowAmount: {
    fontSize: 15,
    fontWeight: '700',
  },
  rowMeta: {
    fontSize: 12,
    color: colors.textFaint,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: colors.inputBg,
    marginHorizontal: 16,
  },
});
