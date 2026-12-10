import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
import { ApiError } from '../api/client';
import BackButton from '../components/BackButton';

type Props = NativeStackScreenProps<RootStackParamList, 'AddBrand'>;

export default function AddBrandScreen({ navigation, route }: Props) {
  const forPurchase = route.params?.forPurchase === true;
  useScreenStatusBar('dark-content', colors.white);
  const { brands, createBrand } = useShopData();
  const [brandName, setBrandName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Opened from Add Purchase ("Others"): close this screen and return to that
  // same Add Purchase with the brand selected. popTo, not navigate: navigate
  // would open a second Add Purchase on top of this screen.
  const finish = (name: string) => {
    if (forPurchase) {
      navigation.popTo('AddPurchase', { newBrand: name }, { merge: true });
    } else {
      navigation.goBack();
    }
  };

  const handleBrandNameChange = (value: string) => {
    setBrandName(value);
    if (error) {
      setError('');
    }
  };

  const handleAddBrand = async () => {
    const trimmed = brandName.trim();
    if (!trimmed) {
      return;
    }

    const existing = brands.find(b => b.name.toLowerCase() === trimmed.toLowerCase());
    // From Add Purchase, a brand that already exists is simply selected.
    if (existing && forPurchase && existing.active !== false) {
      finish(existing.name);
      return;
    }
    if (existing) {
      setError(
        existing.active === false
          ? 'This brand has been disabled by the admin and cannot be added again.'
          : 'This brand is already added',
      );
      return;
    }

    setSaving(true);
    try {
      const created = await createBrand(trimmed);
      finish(created.name);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 409
          ? err.message === 'Brand already exists'
            ? 'This brand is already added'
            : err.message
          : 'Could not add brand. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.headerRow}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>Add Brand</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.label}>Brand</Text>
          <TextInput
            style={[styles.input, error ? styles.inputError : null]}
            placeholder="Enter Brand Name"
            placeholderTextColor={colors.textDisabled}
            value={brandName}
            onChangeText={handleBrandNameChange}
            autoCapitalize="words"
          />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>

        <TouchableOpacity
          style={[styles.button, (!brandName.trim() || saving) && styles.buttonDisabled]}
          onPress={handleAddBrand}
          disabled={!brandName.trim() || saving}>
          <Text style={styles.buttonText}>{saving ? 'Adding…' : 'Add Brand'}</Text>
        </TouchableOpacity>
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
    padding: 20,
    shadowColor: colors.black,
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 4,
  },
  label: {
    fontFamily: fonts.robotoMedium,
    fontSize: 16,
    color: colors.textMuted,
    marginBottom: 10,
  },
  input: {
    fontFamily: fonts.robotoRegular,
    backgroundColor: colors.inputBg,
    borderRadius: 10,
    height: 48,
    paddingHorizontal: 12,
    fontSize: 16,
    color: colors.text,
  },
  inputError: {
    borderWidth: 1,
    borderColor: colors.danger,
  },
  errorText: {
    fontFamily: fonts.robotoRegular,
    fontSize: 14,
    color: colors.danger,
    marginTop: 8,
  },
  button: {
    backgroundColor: colors.primary,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontFamily: fonts.robotoSemiBold,
    color: colors.white,
    fontSize: 18,
  },
});
