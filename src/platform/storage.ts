import { Preferences } from '@capacitor/preferences'
import { isNative } from './native'

type MaybePromise<T> = T | Promise<T>

/** Synchronous (localStorage) or asynchronous (Capacitor Preferences) key-value storage. */
export interface StorageBackend {
  keys(): MaybePromise<string[]>
  getItem(key: string): MaybePromise<string | null>
  setItem(key: string, value: string): MaybePromise<void>
}

/** localStorage, or null when it is unavailable (private mode, blocked site data). */
export function localStorageBackend(): StorageBackend | null {
  try {
    const ls = window.localStorage
    const probe = '__pofik_probe__'
    ls.setItem(probe, '1')
    ls.removeItem(probe)
    return {
      keys: () => Object.keys(ls),
      getItem: (k) => ls.getItem(k),
      setItem: (k, v) => ls.setItem(k, v),
    }
  } catch {
    return null
  }
}

/**
 * Capacitor Preferences (SharedPreferences on Android, UserDefaults on iOS), so
 * progress doesn't depend on the WebView's origin or its site data.
 */
export function preferencesBackend(): StorageBackend {
  return {
    keys: async () => (await Preferences.keys()).keys,
    getItem: async (key) => (await Preferences.get({ key })).value,
    setItem: (key, value) => Preferences.set({ key, value }),
  }
}

/**
 * Key-value store with an in-memory cache. `init()` loads every entry, so
 * reads after it are synchronous whichever backend is behind it; writes go
 * through in the background.
 */
export class KeyValueStore {
  private readonly cache = new Map<string, unknown>()
  private backend: StorageBackend | null = null
  private readonly createBackend: () => StorageBackend | null
  private readonly prefix: string

  constructor(createBackend: () => StorageBackend | null, prefix = 'pofik:v1:') {
    this.createBackend = createBackend
    this.prefix = prefix
  }

  async init() {
    this.backend = this.createBackend()
    if (!this.backend) return
    const backend = this.backend
    const readKeys = () => Promise.resolve().then(() => backend.keys())
    let all: string[]
    try {
      // Asked twice before giving up, since giving up means a session without saving.
      all = await readKeys().catch(readKeys)
    } catch (error) {
      // Nothing could be read, so keep this session in memory: writing now would
      // replace the player's stored progress with a fresh start.
      console.warn('Pofik: storage unavailable, progress is not saved this session', error)
      this.backend = null
      return
    }
    const keys = all.filter((k) => k.startsWith(this.prefix))
    // One unreadable entry falls back to its default instead of dropping the rest.
    const values = await Promise.allSettled(keys.map(async (k) => backend.getItem(k)))
    keys.forEach((full, i) => {
      const result = values[i]
      if (result.status === 'rejected' || result.value === null) return
      const raw = result.value
      try {
        this.cache.set(full.slice(this.prefix.length), JSON.parse(raw))
      } catch {
        // Ignore corrupted entries; defaults take over.
      }
    })
  }

  get<T>(key: string, fallback: T): T {
    return this.cache.has(key) ? (this.cache.get(key) as T) : fallback
  }

  set<T>(key: string, value: T) {
    this.cache.set(key, value)
    try {
      void Promise.resolve(this.backend?.setItem(this.prefix + key, JSON.stringify(value))).catch(
        () => {},
      )
    } catch {
      // Quota or privacy errors: keep the in-memory value for this session.
    }
  }
}

export const storage = new KeyValueStore(isNative ? preferencesBackend : localStorageBackend)
