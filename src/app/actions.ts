import type { Game } from '../game/Game'
import { dailyKey, dailySeed } from '../game/daily'
import { monetization } from '../platform/monetization'
import { wakeLock } from '../platform/wakeLock'
import { playModeOf, useAppStore, type RunMode, type Screen } from './store'

const setScreen = (screen: Screen) => useAppStore.getState().setScreen(screen)

/** A run is on screen: tell the ad provider and keep the screen awake. */
function gameplayStart() {
  monetization.gameplayStart()
  wakeLock.acquire()
}

export function gameplayStop() {
  monetization.gameplayStop()
  wakeLock.release()
}

export function play(game: Game, mode: RunMode = 'classic') {
  // A second tap on a button that is still fading out must not start another run.
  if (useAppStore.getState().screen === 'playing') return
  const day = mode === 'daily' ? dailyKey() : null
  // Playing in the small hours unlocks a secret look.
  if (new Date().getHours() < 4) useAppStore.getState().unlockSecret('nightOwl')
  useAppStore.getState().startRun({ mode, day })
  // Daily and challenge runs are the same for everyone, so no ad-powered second chance.
  const challenge = mode === 'challenge' ? useAppStore.getState().challenge : null
  const seed = day ? dailySeed(day) : challenge?.seed
  game.startRun({
    mode: playModeOf(mode),
    ...(seed !== undefined ? { seed, canContinue: false } : {}),
  })
  gameplayStart()
  setScreen('playing')
}

/** Starts a new run in the same mode as the last one. */
export function restart(game: Game) {
  play(game, useAppStore.getState().run.mode)
}

/** Pauses a run in play. Does nothing while Pofik is dying: game over is on its way. */
export function pause(game: Game) {
  if (game.mode !== 'playing') return
  game.pause()
  gameplayStop()
  setScreen('paused')
}

export function resume(game: Game) {
  if (game.mode !== 'paused') return
  game.resume()
  gameplayStart()
  setScreen('playing')
}

export function home(game: Game) {
  game.toTitle()
  gameplayStop()
  setScreen('title')
}

/** Back to the title screen with the wardrobe open, so a new unlock can be tried on. */
export function openWardrobe(game: Game) {
  home(game)
  setScreen('wardrobe')
}

/**
 * Android's back button: pauses a run, closes a title submenu, leaves the
 * game-over screen. False at the title and on the pause menu (where a player
 * coming back from another app lands), so the app goes to the background and
 * the run stays paused; Resume is the menu's own button.
 */
export function back(game: Game): boolean {
  const { screen } = useAppStore.getState()
  switch (screen) {
    case 'playing':
      pause(game)
      return true
    case 'over':
      home(game)
      return true
    case 'wardrobe':
    case 'achievements':
    case 'modes':
    case 'missions':
    case 'stats':
      setScreen('title')
      return true
    case 'boot':
    case 'title':
    case 'paused':
      return false
  }
}

export async function playAgain(game: Game) {
  await monetization.maybeInterstitial('run-end')
  restart(game)
}

/** Shows a rewarded ad; continues the run only if it was watched to the end. */
export async function continueWithAd(game: Game) {
  const result = await monetization.showRewarded('continue')
  if (result !== 'rewarded') return false
  game.continueRun()
  gameplayStart()
  setScreen('playing')
  return true
}
