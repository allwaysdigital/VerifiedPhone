import { Platform } from 'react-native';
import { claimSubscribeEvent } from '../api/subscription';

// The only file that talks to the Meta (Facebook) SDK. Used to measure app
// install ads, so event names must match what marketing set up.
//
// Never pass seller, buyer, phone or shop details here, and never call
// setUserData / setUserID. The functions below take no free-form data on
// purpose. There is no Start Trial event: the trial starts automatically at
// sign-up, so it would duplicate Complete Registration.

type MetaSdk = typeof import('react-native-fbsdk-next');

// Ads tracking must never break the action it reports on. The SDK is only
// linked on Android (see react-native.config.js), so it's loaded lazily.
function withLogger(log: (logger: MetaSdk['AppEventsLogger']) => void): void {
  if (Platform.OS !== 'android') {
    return;
  }
  try {
    const sdk: MetaSdk = require('react-native-fbsdk-next');
    log(sdk.AppEventsLogger);
  } catch (err) {
    console.warn('Meta event was not logged', err);
  }
}

export function logRegistrationCompleted(): void {
  withLogger(logger =>
    logger.logEvent(logger.AppEvents.CompletedRegistration, {
      [logger.AppEventParams.RegistrationMethod]: 'phone',
    }),
  );
}

export function logFirstPhoneAdded(): void {
  withLogger(logger => logger.logEvent('FirstPhoneAdded'));
}

export function logFirstSaleCompleted(): void {
  withLogger(logger => logger.logEvent('FirstSaleCompleted'));
}

// Asks the server for the shop's first subscription payment and reports it.
// Safe to call whenever the shop is active: the server hands it out once, and
// never for renewals.
export async function reportFirstSubscription(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  try {
    const event = await claimSubscribeEvent();
    if (!event) {
      return;
    }
    withLogger(logger =>
      logger.logEvent(logger.AppEvents.Subscribe, event.amount, {
        plan: event.planId,
        [logger.AppEventParams.OrderId]: event.orderId,
        [logger.AppEventParams.Currency]: 'INR',
      }),
    );
  } catch {
    // Offline or an older server: the next load of the shop tries again.
  }
}
