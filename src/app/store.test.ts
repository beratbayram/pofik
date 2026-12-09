import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MISSIONS } from '../game/missions'

const data = vi.hoisted(() => new Map<string, string>())

vi.mock('../platform/storage', async (importActual) => {
  const { KeyValueStore } = await importActual<typeof import('../platform/storage')>()
  return {
    storage: new KeyValueStore(() => ({
      keys: () => [...data.keys()],
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
    })),
  }
})

/** A fresh store over the given stored entries. */
async function load(stored: Record<string, unknown>) {
  data.clear()
  for (const [k, v] of Object.entries(stored)) data.set(`pofik:v1:${k}`, JSON.stringify(v))
  vi.resetModules()
  const { storage } = await import('../platform/storage')
  await storage.init()
  const { useAppStore } = await import('./store')
  useAppStore.getState().hydrate()
  return useAppStore
}

const saved = (key: string) => JSON.parse(data.get(`pofik:v1:${key}`) ?? 'null')

describe('app store', () => {
  beforeEach(() => {
    data.clear()
  })

  it('saves a mission finished by the end of a daily run', async () => {
    const daily = MISSIONS.findIndex((m) => m.goal.type === 'daily')
    const store = await load({
      stats: { missions: 9 },
      missions: {
        next: daily + 1,
        active: [
          { index: daily, progress: 0 },
          { index: 0, progress: 0 },
          { index: 1, progress: 0 },
        ],
      },
    })
    const before = store.getState().stats
    store.getState().startRun({ mode: 'daily', day: '2026-12-09' })
    store.getState().record({ type: 'end', score: 5, catches: 3, misses: 1 })

    expect(saved('stats').missions).toBe(10)
    expect(store.getState().stats.missions).toBe(10)
    expect(before.missions).toBe(9)
    expect(store.getState().toasts.map((t) => t.type)).toEqual(['mission', 'decor'])
  })

  it('boots on broken or old stored values', async () => {
    const store = await load({
      best: '12',
      achievements: { combo5: true },
      secrets: 3,
      settings: null,
      hints: 'none',
      daily: { day: 7, best: 3 },
      modeBest: null,
    })
    const state = store.getState()
    expect(state.best).toBe(0)
    expect(state.achievements).toEqual([])
    expect(state.secrets).toEqual([])
    expect(state.settings).toMatchObject({ sound: true, music: true, haptics: true })
    expect(state.hints).toEqual({ tapFly: false, avoidBee: false, holdStill: false })
    expect(state.daily).toBeNull()
    expect(state.modeBest).toEqual({ rush: 0, sharp: 0 })
  })

  it('keeps stored settings of the right type and defaults the rest', async () => {
    const store = await load({ settings: { sound: 'off', music: false, lang: 'tr' } })
    expect(store.getState().settings).toEqual({
      sound: true,
      music: false,
      haptics: true,
      contrast: false,
      lang: 'tr',
    })
  })

  it('counts a daily finished with no points as played', async () => {
    const { playedDaily } = await import('./store')
    expect(playedDaily({ day: '2026-12-09', best: 0 }, '2026-12-09')).toBe(true)
    expect(playedDaily({ day: '2026-12-08', best: 40 }, '2026-12-09')).toBe(false)
    expect(playedDaily(null, '2026-12-09')).toBe(false)
  })
})
