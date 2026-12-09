import { Capacitor } from '@capacitor/core'

/** True inside the Capacitor apps (Android, iOS), false in the browser and the PWA. */
export const isNative = Capacitor.isNativePlatform()

/** The public web address, for links shared from the app (its own origin is local). */
export const WEB_URL = 'https://pofik.beratbayram.com/'
