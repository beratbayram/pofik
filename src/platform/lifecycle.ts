import { App } from '@capacitor/app'
import type { PluginListenerHandle } from '@capacitor/core'
import { isNative } from './native'

/** Removes Capacitor listeners that were added asynchronously. */
const removeAll = (handles: Promise<PluginListenerHandle>[]) => {
  for (const handle of handles) void handle.then((h) => h.remove())
}

/**
 * Calls `onHide` when the app goes to the background and `onShow` when it
 * returns. The app also gets Capacitor's pause and resume, so either may fire
 * twice; both callbacks must be safe to repeat.
 */
export function watchVisibility(onHide: () => void, onShow: () => void) {
  const handle = () => (document.visibilityState === 'hidden' ? onHide() : onShow())
  document.addEventListener('visibilitychange', handle)
  window.addEventListener('pagehide', onHide)
  const native = isNative
    ? [App.addListener('pause', onHide), App.addListener('resume', onShow)]
    : []
  return () => {
    document.removeEventListener('visibilitychange', handle)
    window.removeEventListener('pagehide', onHide)
    removeAll(native)
  }
}

/**
 * Android's back button or gesture. `onBack` returns false when there is
 * nothing to close, and the app then goes to the background like any other
 * app at its first screen. Does nothing on the web or on iOS, which has no
 * back button.
 */
export function watchBackButton(onBack: () => boolean) {
  if (!isNative) return () => {}
  const native = [
    App.addListener('backButton', () => {
      if (!onBack()) void App.minimizeApp()
    }),
  ]
  return () => removeAll(native)
}

/** Phones held sideways get a "rotate back" overlay and the game pauses. */
export const landscapePhoneQuery =
  '(orientation: landscape) and (pointer: coarse) and (max-height: 540px)'

export const prefersReducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
