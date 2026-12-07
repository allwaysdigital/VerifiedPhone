import { Alert, Platform, ToastAndroid } from 'react-native';
import Share from 'react-native-share';

const setOS = (os: 'ios' | 'android') => Object.defineProperty(Platform, 'OS', { value: os, configurable: true });

afterEach(() => jest.clearAllMocks());

describe('iOS · confirmation messages', () => {
  const { showToast } = jest.requireActual('../../src/utils/toast');

  test('Android shows a toast', () => {
    setOS('android');
    const toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => {});
    showToast('Purchase saved');
    expect(toast).toHaveBeenCalledWith('Purchase saved', ToastAndroid.SHORT);
  });

  test('iOS (no toasts) shows a short alert instead', () => {
    setOS('ios');
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    showToast('Purchase saved');
    expect(alert).toHaveBeenCalledWith('Purchase saved');
  });
});

describe('iOS · PDF downloads', () => {
  const { savePdfToDownloads } = jest.requireActual('../../src/native/downloads');

  test('opens Apple’s "Save to Files" sheet with the PDF', async () => {
    setOS('ios');
    await savePdfToDownloads('/var/mobile/tmp/invoice.pdf', 'Invoice-MP-2026-27-0002', 'Invoice downloaded');
    expect(Share.open).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'file:///var/mobile/tmp/invoice.pdf',
        type: 'application/pdf',
        filename: 'Invoice-MP-2026-27-0002',
        saveToFiles: true,
        failOnCancel: false,
      }),
    );
  });
});
