import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';
import { useScreenStatusBar } from '../hooks/useScreenStatusBar';
import { useShopData } from '../context/ShopDataContext';
import BackButton from '../components/BackButton';
import EmptyState from '../components/EmptyState';
import PlusIcon from '../assets/icons/plus.svg';
import TrashIcon from '../assets/icons/trash.svg';
import type { Brand } from '../types/domain';
import { saveErrorMessage } from '../utils/upload';

type Props = NativeStackScreenProps<RootStackParamList, 'Brands'>;

export default function BrandsScreen({ navigation }: Props) {
  useScreenStatusBar('dark-content', colors.white);
  const { brands, deleteBrand } = useShopData();
  const [removingId, setRemovingId] = useState<string | null>(null);

  // Only brands this shop added can be removed; defaults have no button.
  const confirmRemove = (brand: Brand) => {
    Alert.alert(
      `Remove ${brand.name}?`,
      `${brand.name} will no longer appear in your brand list. Phones already saved under it are not changed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setRemovingId(brand.id);
            try {
              await deleteBrand(brand.id);
            } catch (error) {
              Alert.alert('Could not remove brand', saveErrorMessage(error, 'this change'));
            } finally {
              setRemovingId(null);
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <BackButton onPress={() => navigation.goBack()} />
          <Text style={styles.headerTitle}>Brands</Text>
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('AddBrand')}
          hitSlop={12}>
          <PlusIcon width={24} height={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {brands.length === 0 ? (
          <EmptyState message="No brands found" />
        ) : (
          <View style={styles.card}>
            {brands.map(brand => (
              <View key={brand.id} style={styles.brandRow}>
                <View style={styles.brandNameWrap}>
                  <Text style={[styles.brandName, brand.active === false && styles.brandNameDisabled]}>
                    {brand.name}
                  </Text>
                  {brand.active === false ? (
                    <Text style={styles.disabledTag}>Disabled by admin</Text>
                  ) : null}
                </View>
                {brand.custom ? (
                  removingId === brand.id ? (
                    <ActivityIndicator size="small" color={colors.danger} />
                  ) : (
                    <TouchableOpacity
                      hitSlop={12}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${brand.name}`}
                      onPress={() => confirmRemove(brand)}>
                      <TrashIcon width={20} height={20} color={colors.danger} />
                    </TouchableOpacity>
                  )
                ) : null}
              </View>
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontFamily: fonts.robotoSemiBold,
    fontSize: 18,
    color: colors.text,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 12,
    gap: 8,
    shadowColor: colors.black,
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
    elevation: 2,
  },
  brandRow: {
    backgroundColor: colors.inputBg,
    borderRadius: 10,
    height: 42,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  brandName: {
    fontFamily: fonts.robotoRegular,
    fontSize: 16,
    color: colors.textMuted,
  },
  brandNameDisabled: {
    color: colors.textDisabled,
    textDecorationLine: 'line-through',
  },
  disabledTag: {
    fontFamily: fonts.robotoRegular,
    fontSize: 12,
    color: colors.danger,
  },
});
