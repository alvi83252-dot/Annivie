import { Capacitor } from '@capacitor/core';

/** True inside a packaged Capacitor app, false in a browser. */
export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function isAndroidApp(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}
