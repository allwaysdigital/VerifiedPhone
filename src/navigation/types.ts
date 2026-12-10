import type { NavigatorScreenParams } from '@react-navigation/native';
import type { PlanId } from '../types/domain';
import type { DatePreset } from '../utils/dateRange';

export type PendingShopDetails = {
  shopName: string;
  gstNumber: string;
  address: string;
  contactNumber: string;
  shopLogoUri: string | null;
};

export type PendingPurchaseData = {
  brand: string;
  model: string;
  color: string;
  ram: string;
  storage: string;
  condition: string;
  batteryHealth: string;
  imei1: string;
  imei2: string;
  purchasePrice: string;
  expectedSale: string;
  accessories: string[];
  fullName: string;
  mobileNumber: string;
  city: string;
  phoneFrontImage: string | null;
  phoneBackImage: string | null;
  oldPhoneBill: string | null;
  sellerPhoto: string | null;
  aadhaarFront: string | null;
  aadhaarBack: string | null;
};

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Login: { pendingShopDetails?: PendingShopDetails } | undefined;
  OtpVerify: {
    dialCode: string;
    phoneNumber: string;
    sessionId: string;
    pendingShopDetails?: PendingShopDetails;
  };
  Register: undefined;
  CompleteProfile: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  DigitalSignature: { purchaseData: PendingPurchaseData };
  DeviceDetails: { deviceId: string };
  DeviceHistory: { imei1: string };
  Brands: undefined;
  // forPurchase: opened from Add Purchase's "Others"; the new brand is sent
  // back and selected there.
  AddBrand: { forPurchase?: boolean } | undefined;
  AddSale: { deviceId?: string } | undefined;
  Stock: undefined;
  StockList: { brand?: string; searchQuery?: string } | undefined;
  StockReportPreview: {
    filter: 'All' | 'Available' | 'Sold';
    query: string;
    brand?: string;
    datePreset?: 'All Time' | 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom';
    customStartIso?: string;
    customEndIso?: string;
  };
  // With a deviceId the screen edits that purchase instead of adding one.
  // newBrand: a brand just added from the brand list, to select.
  AddPurchase: { deviceId?: string; newBrand?: string } | undefined;
  PurchaseList: { datePreset?: DatePreset } | undefined;
  SaleList: { datePreset?: DatePreset } | undefined;
  ProfitList: { datePreset?: DatePreset } | undefined;
  TransactionReportPreview: {
    mode: 'purchase' | 'sale' | 'profit';
    query: string;
    datePreset?: 'All Time' | 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom';
    customStartIso?: string;
    customEndIso?: string;
  };
  InvoicePreview: {
    deviceId: string;
    customerName: string;
    customerMobile: string;
    customerAddress: string;
    salePrice: number;
    warrantyPeriod: string;
  };
  PoliceExportRecord: { deviceId: string };
  SubscriptionPlans: undefined;
  PaymentStatus: {
    status: 'success' | 'activating' | 'failed';
    planId: PlanId;
    subscriptionId?: string;
  };
  PlanDetail: { planId: PlanId };
  TrialActivated: { planId: PlanId };
  ManageSubscription: undefined;
  AppSupport: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Reports: undefined;
  Settings: undefined;
};
