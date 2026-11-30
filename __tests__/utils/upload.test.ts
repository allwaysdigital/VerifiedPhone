import { removedOptionalImages } from '../../src/api/devices';
import { imageFieldToFormFile } from '../../src/api/client';
import { saveErrorMessage, savingLabel } from '../../src/utils/upload';

describe('VP-07 · save progress text', () => {
  test('shows the upload percentage while photos are sending', () => {
    expect(savingLabel(0)).toBe('Uploading photos… 0%');
    expect(savingLabel(0.456)).toBe('Uploading photos… 46%');
  });

  test('says "Saving…" before progress is known and once the upload is done', () => {
    expect(savingLabel(null)).toBe('Saving…');
    expect(savingLabel(1)).toBe('Saving…');
  });
});

describe('VP-17 · editing only re-uploads changed photos', () => {
  test('a new local photo is uploaded', () => {
    expect(imageFieldToFormFile('file:///data/photo.jpg')).toEqual({
      uri: 'file:///data/photo.jpg',
      name: 'photo.jpg',
      type: 'image/jpeg',
    });
  });

  test('a photo the server already has is not sent again', () => {
    expect(imageFieldToFormFile('https://cdn.example/front.jpg')).toBeUndefined();
    expect(imageFieldToFormFile('http://10.0.2.2:4000/uploads/front.jpg')).toBeUndefined();
    expect(imageFieldToFormFile(null)).toBeUndefined();
  });
});

describe('VP-17 · removing an optional photo while editing', () => {
  const base = {
    brand: 'Samsung', model: 'A52', color: '', ram: '', storage: '', condition: 'Good',
    batteryHealth: '', imei1: '', imei2: '', purchasePrice: '8000', expectedSalePrice: '',
    accessories: [], sellerName: 'S', sellerMobile: '9999900001', sellerAddress: '', sellerCity: '',
    phoneFrontImageUri: 'https://x/front.jpg',
    phoneBackImageUri: 'https://x/back.jpg',
    oldPhoneBillUri: null,
    sellerPhotoUri: null,
    aadhaarFrontUri: 'https://x/af.jpg',
    aadhaarBackUri: 'https://x/ab.jpg',
  };

  test('lists only the optional photos that are now empty', () => {
    expect(removedOptionalImages(base)).toEqual(['oldPhoneBill', 'sellerPhoto']);
  });

  test('never lists required photos', () => {
    expect(removedOptionalImages({ ...base, phoneFrontImageUri: null, aadhaarFrontUri: null })).toEqual([
      'oldPhoneBill',
      'sellerPhoto',
    ]);
  });
});

describe('VP-17 · save error messages', () => {
  const { ApiError } = jest.requireActual('../../src/api/apiError');

  test('only a network failure says "check your connection"', () => {
    expect(saveErrorMessage(new TypeError('Network request failed'), 'your changes')).toMatch(
      /check your internet connection/,
    );
  });

  test('a server refusal shows the server’s reason', () => {
    const msg = saveErrorMessage(
      new ApiError(409, 'This phone is already sold, so its purchase can no longer be edited.'),
      'your changes',
    );
    expect(msg).toBe(
      'Could not save your changes: This phone is already sold, so its purchase can no longer be edited.',
    );
    expect(msg).not.toMatch(/connection/);
  });

  test('a server without the edit feature is not reported as a network problem', () => {
    expect(saveErrorMessage(new ApiError(404, 'Not found'), 'your changes')).toMatch(
      /server does not support this yet/,
    );
  });

  test('an expired login says so', () => {
    expect(saveErrorMessage(new ApiError(401, 'Unauthorized'), 'this purchase')).toMatch(/log in again/);
  });
});
