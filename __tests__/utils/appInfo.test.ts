import fs from 'fs';
import path from 'path';
import {
  ANDROID_APP_VERSION,
  IOS_APP_VERSION,
  SUPPORT_PHONE,
  SUPPORT_WHATSAPP,
} from '../../src/constants/app';

describe('VP-12 · support number', () => {
  test('uses the real number for phone and WhatsApp', () => {
    expect(SUPPORT_PHONE).toBe('+91 97374 18881');
    expect(SUPPORT_WHATSAPP).toBe(SUPPORT_PHONE);
  });

  test('no placeholder number is left anywhere in the app or server code', () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== 'node_modules') walk(full);
        } else if (/\.(ts|tsx|js|html)$/.test(entry.name)) {
          // Code comments may mention the format; actual strings may not.
          const code = fs
            .readFileSync(full, 'utf8')
            .split('\n')
            .filter(line => !/^\s*(\/\/|\*)/.test(line))
            .join('\n');
          if (/98765 43210|9876543210/.test(code)) hits.push(full);
        }
      });
    };
    walk(path.join(__dirname, '../../src'));
    walk(path.join(__dirname, '../../server/src'));
    expect(hits).toEqual([]);
  });
});

describe('VP-20 · version shown in the app', () => {
  test('Android matches versionName in build.gradle', () => {
    const gradle = fs.readFileSync(path.join(__dirname, '../../android/app/build.gradle'), 'utf8');
    const versionName = gradle.match(/versionName "([^"]+)"/)?.[1];
    expect(ANDROID_APP_VERSION).toBe(versionName);
  });

  test('iOS matches MARKETING_VERSION in the Xcode project', () => {
    const pbx = fs.readFileSync(
      path.join(__dirname, '../../ios/VerifiedPhone.xcodeproj/project.pbxproj'),
      'utf8',
    );
    const versions = new Set(Array.from(pbx.matchAll(/MARKETING_VERSION = ([^;]+);/g), m => m[1]));
    expect(Array.from(versions)).toEqual([IOS_APP_VERSION]);
  });
});
