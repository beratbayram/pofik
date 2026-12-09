import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { isNative } from './native'

/**
 * Vibration feedback. The app uses @capacitor/haptics; on the web the
 * Vibration API works on Android browsers only (iOS Safari has none), so the
 * setting is hidden where unsupported.
 */
const webSupported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
const supported = isNative || webSupported
let enabled = true

function vibrate(pattern: number | number[]) {
  if (!webSupported || !enabled) return
  try {
    navigator.vibrate(pattern)
  } catch {
    // Some browsers throw before the first user gesture.
  }
}

function native(effect: () => Promise<void>) {
  if (enabled) effect().catch(() => {})
}

const web = {
  tap: () => vibrate(6),
  light: () => vibrate(12),
  sting: () => vibrate([40, 40, 60]),
  heavy: () => vibrate(90),
  warn: () => vibrate([40, 70, 40, 70, 40]),
}

const app: typeof web = {
  tap: () => native(() => Haptics.impact({ style: ImpactStyle.Light })),
  light: () => native(() => Haptics.impact({ style: ImpactStyle.Medium })),
  sting: () => native(() => Haptics.notification({ type: NotificationType.Error })),
  heavy: () => native(() => Haptics.impact({ style: ImpactStyle.Heavy })),
  warn: () => native(() => Haptics.notification({ type: NotificationType.Warning })),
}

export const haptics = {
  supported,
  setEnabled(value: boolean) {
    enabled = value
  },
  ...(isNative ? app : web),
}
