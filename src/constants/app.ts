import { Platform } from 'react-native';

// Shown in Settings → About App and App Support. Android and iOS are released
// separately, so each has its own version. Update on every release; a test
// checks these match android/app/build.gradle (versionName) and the iOS
// project (MARKETING_VERSION).
export const ANDROID_APP_VERSION = '1.1';
export const IOS_APP_VERSION = '1.0';
export const APP_VERSION = Platform.OS === 'ios' ? IOS_APP_VERSION : ANDROID_APP_VERSION;
export const APP_BUILD = '2026.12.10';

// Shown in place of the shop name until the dealer's own shop has loaded.
export const APP_NAME = 'Verified Phone';

// The one place the support contact is set (VP-12). Call and WhatsApp both use it.
export const SUPPORT_PHONE = '+91 97374 18881';
export const SUPPORT_EMAIL = 'support@verifiedphone.app';
export const SUPPORT_WHATSAPP = SUPPORT_PHONE;

// Public policy pages (GitHub Pages: always on, unlike the free API server).
export const PRIVACY_POLICY_URL = 'https://allwaysdigital.github.io/VerifiedPhone/privacy-policy/';
export const DELETE_ACCOUNT_URL = 'https://allwaysdigital.github.io/VerifiedPhone/delete-account/';
