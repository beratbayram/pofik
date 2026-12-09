import { Share } from '@capacitor/share'
import { isNative } from './native'

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed'

/**
 * Opens the system share sheet where there is one (the app, most phones),
 * otherwise copies the text to the clipboard.
 */
export async function share(text: string, url: string): Promise<ShareResult> {
  if (isNative) {
    try {
      await Share.share({ text, url })
      return 'shared'
    } catch (error) {
      return error instanceof Error && /cancel/i.test(error.message) ? 'cancelled' : 'failed'
    }
  }
  const data = { text, url }
  if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare?.(data) !== false) {
    try {
      await navigator.share(data)
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`)
    return 'copied'
  } catch {
    return 'failed'
  }
}
