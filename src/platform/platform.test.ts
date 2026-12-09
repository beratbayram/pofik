import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFrequencyCap } from './monetization/frequencyCap'
import { KeyValueStore, type StorageBackend } from './storage'

function memoryBackend(
  seed: Record<string, string> = {},
): StorageBackend & { data: Map<string, string> } {
  const data = new Map(Object.entries(seed))
  return {
    data,
    keys: () => [...data.keys()],
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  }
}

describe('KeyValueStore', () => {
  it('loads prefixed keys and ignores others', async () => {
    const backend = memoryBackend({ 'pofik:v1:best': '12', other: '"x"' })
    const store = new KeyValueStore(() => backend)
    await store.init()
    expect(store.get('best', 0)).toBe(12)
    expect(store.get('other', 'fallback')).toBe('fallback')
  })

  it('persists writes as JSON', async () => {
    const backend = memoryBackend()
    const store = new KeyValueStore(() => backend)
    await store.init()
    store.set('settings', { sound: false })
    expect(backend.data.get('pofik:v1:settings')).toBe('{"sound":false}')
  })

  it('loads and writes through an asynchronous backend', async () => {
    const data = new Map([['pofik:v1:best', '7']])
    const store = new KeyValueStore(() => ({
      keys: async () => [...data.keys()],
      getItem: async (k) => data.get(k) ?? null,
      setItem: async (k, v) => void data.set(k, v),
    }))
    await store.init()
    expect(store.get('best', 0)).toBe(7)
    store.set('best', 9)
    expect(store.get('best', 0)).toBe(9)
    await Promise.resolve()
    expect(data.get('pofik:v1:best')).toBe('9')
  })

  it('keeps the in-memory value when an asynchronous write fails', async () => {
    const store = new KeyValueStore(() => ({
      keys: async () => [],
      getItem: async () => null,
      setItem: () => Promise.reject(new Error('disk full')),
    }))
    await store.init()
    expect(() => store.set('best', 4)).not.toThrow()
    expect(store.get('best', 0)).toBe(4)
  })

  it('skips an entry that fails to load and keeps the rest', async () => {
    const data = new Map([
      ['pofik:v1:best', '7'],
      ['pofik:v1:broken', '1'],
    ])
    const store = new KeyValueStore(() => ({
      keys: async () => [...data.keys()],
      getItem: async (k) => {
        if (k === 'pofik:v1:broken') throw new Error('unreadable')
        return data.get(k) ?? null
      },
      setItem: async (k, v) => void data.set(k, v),
    }))
    await store.init()
    expect(store.get('best', 0)).toBe(7)
    expect(store.get('broken', 0)).toBe(0)
    store.set('best', 8)
    await Promise.resolve()
    expect(data.get('pofik:v1:best')).toBe('8')
  })

  it('works in memory when storage is unavailable', async () => {
    const store = new KeyValueStore(() => null)
    await store.init()
    store.set('best', 5)
    expect(store.get('best', 0)).toBe(5)
  })

  it('survives a backend that throws on write and corrupted entries', async () => {
    const backend = memoryBackend({ 'pofik:v1:broken': '{nope' })
    backend.setItem = () => {
      throw new Error('quota')
    }
    const store = new KeyValueStore(() => backend)
    await store.init()
    expect(store.get('broken', 'default')).toBe('default')
    expect(() => store.set('best', 3)).not.toThrow()
    expect(store.get('best', 0)).toBe(3)
  })
})

describe('KeyValueStore when nothing can be read', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('asks twice, then keeps the session in memory without touching stored data', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const backend = memoryBackend({ 'pofik:v1:best': '40' })
    let asked = 0
    backend.keys = () => {
      asked++
      throw new Error('bridge down')
    }
    const store = new KeyValueStore(() => backend)
    await store.init()
    expect(asked).toBe(2)
    store.set('best', 1)
    expect(store.get('best', 0)).toBe(1)
    expect(backend.data.get('pofik:v1:best')).toBe('40')
  })

  it('loads everything when the second try works', async () => {
    const backend = memoryBackend({ 'pofik:v1:best': '40' })
    const keys = backend.keys
    let asked = 0
    backend.keys = () => {
      if (asked++ === 0) throw new Error('not yet')
      return keys()
    }
    const store = new KeyValueStore(() => backend)
    await store.init()
    expect(store.get('best', 0)).toBe(40)
  })
})

describe('wake lock', () => {
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function fakeWakeLock() {
    const locks: { released: boolean }[] = []
    vi.stubGlobal('navigator', {
      wakeLock: {
        request: async () => {
          const lock = {
            released: false,
            addEventListener: () => {},
            release: async () => {
              lock.released = true
            },
          }
          locks.push(lock)
          return lock
        },
      },
    })
    return locks
  }

  it('takes one lock for overlapping requests and lets it go', async () => {
    const locks = fakeWakeLock()
    const { wakeLock } = await import('./wakeLock')
    wakeLock.acquire()
    wakeLock.restore()
    wakeLock.acquire()
    await flush()
    expect(locks).toHaveLength(1)
    wakeLock.release()
    await flush()
    expect(locks[0].released).toBe(true)
  })

  it('lets go of a lock that arrives after the run ended', async () => {
    const locks = fakeWakeLock()
    const { wakeLock } = await import('./wakeLock')
    wakeLock.acquire()
    wakeLock.release()
    await flush()
    expect(locks).toHaveLength(1)
    expect(locks[0].released).toBe(true)
  })
})

describe('frequency cap', () => {
  it('needs enough runs and enough time between interstitials', () => {
    let now = 0
    const cap = createFrequencyCap({ everyRuns: 3, minGapMs: 60_000 }, () => now)
    cap.recordRun()
    cap.recordRun()
    expect(cap.shouldShow()).toBe(false)
    cap.recordRun()
    expect(cap.shouldShow()).toBe(true)
    cap.markShown()
    for (let i = 0; i < 3; i++) cap.recordRun()
    now = 30_000
    expect(cap.shouldShow()).toBe(false)
    now = 61_000
    expect(cap.shouldShow()).toBe(true)
  })
})
