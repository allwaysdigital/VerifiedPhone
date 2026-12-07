import { Alert, Platform, ToastAndroid } from 'react-native';

// A short confirmation such as "Purchase saved". Android shows a toast; iOS
// has no toast, so it shows a small alert instead.
export function showToast(message: string): void {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert(message);
  }
}
