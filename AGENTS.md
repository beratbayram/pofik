# AGENTS.md

This file provides guidance to coding agents when working with code in this repository.

Pofik is a portrait, mobile-first web game (React 19, PixiJS 8, TypeScript, Vite 8) shipped
as an offline-capable PWA and, through Capacitor 9, as Android and iOS apps from the same
code. Package manager is pnpm, Node >= 22.12. `README.md` has the player-facing rules,
deploy setup and the Android and iOS workflows; `IDEAS.md` holds parked ideas and `TODO.md`
the open app work.

## Commands

```bash
pnpm dev                               # open http://localhost:5173/ (LAN accessible)
pnpm build                             # tsc -b, vite build, service worker
pnpm preview                           # serve the production build
pnpm typecheck                         # tsc -b
pnpm lint                              # oxlint
pnpm format                            # prettier --write .
pnpm test                              # vitest run (all src/**/*.test.ts)
pnpm test src/game/rules.test.ts       # one file
pnpm test -t "drains faster"           # tests matching a name
pnpm test:watch
pnpm android:sync                      # tsc -b, vite build --mode native, cap sync android
pnpm android:open                      # open android/ in Android Studio
pnpm android:run                       # android:sync, then install on a device or emulator
pnpm ios:sync                          # tsc -b, vite build --mode native, cap sync ios
pnpm ios:open                          # open ios/App in Xcode
pnpm ios:run                           # ios:sync, then install on a device or simulator
```

The Android commands past `android:sync` need Android Studio (its bundled JDK 21 and SDK 37),
the iOS ones past `ios:sync` need Xcode. `ios:sync` itself only needs Node: the iOS project
uses Swift Package Manager, no CocoaPods.

Tests run in Vitest's `node` environment: no DOM, no Pixi.

URL flags for checking behavior: `?debug` (FPS, hitboxes, insect zone), `?slow=0.25`
(time scale), `?seed=42` (deterministic spawns), `?time=100` (start runs later in the
difficulty and day/night curve), `?ads=mock` / `?ads=none` (mock is the dev default). A friend's challenge link is
`?challenge=<seed>.<score>`.
In dev or with `?debug`, `window.__pofik` is the `Game` instance: `snapshot()` returns
the run state and insect positions, `worldToCanvas()` converts world points for
synthetic taps.

## Architecture

### Layers and dependency direction

- `src/game/` is the Pixi game. It never imports React, `app/`, `audio/` or `platform/`.
  Everything external (sound, buzz, weather ambience, music, haptics, HUD output, hint
  and achievement persistence, progress events for stats and missions) arrives as sinks
  in `GameOptions`, wired in `src/app/GameHost.tsx`. It may use `lib/` and `i18n/`.
- `src/app/` is the React UI layered over the canvas: screens, HUD, zustand stores.
- `src/audio/`, `src/platform/`, `src/i18n/`, `src/lib/` are leaf modules.
- Boot order (`src/main.tsx`): `storage.init()` (async), store `hydrate()`, `setLang`,
  `audio.install()`, then the Baloo 2 font and `monetization.init()`, then render. Pixi
  text needs the font loaded first. Storage reads are synchronous after `init()`.

### React and game bridge

- `GameHost` creates the `Game` once (`Game.create` is async) and exposes it through
  `GameContext` / `useGame()`.
- React to game: go through `src/app/actions.ts` (`play`, `pause`, `resume`, `home`,
  `continueWithAd`, ...). These keep `game` mode, the app `screen` and monetization
  `gameplayStart/Stop` in sync; don't call `game.pause()` etc. directly from components.
- Game to React: `game.events` (`caught`, `stung`, `runOver`) and `opts.hud(frame)`,
  which writes `useHudStore`. React never renders per frame: per-frame consumers like
  `HungerBar` subscribe to `useHudStore` outside React and write CSS variables.
- Two state machines run side by side: `useAppStore.screen` (boot, title, wardrobe,
  achievements, modes, missions, stats, playing, paused, over) and `Game.mode` (attract,
  playing, paused, dying, over). Menus sit on top of `attract`, a demo mode where Pofik
  shoots flies by himself.
- Run modes: the app's `RunMode` is a `PlayMode` (`classic | zen | rush | sharp`, rules
  in `game/modes.ts`) or `daily` / `challenge`, which play classic rules on a fixed seed.
  `playModeOf` maps one to the other; `Game.startRun({ mode, seed })` takes the rules.
- `useAppStore` owns persisted progress (best, per-mode bests, settings, look, hints,
  achievements, daily record and streak, stats, missions, secret looks, decorations).
  Each setter writes through `platform/storage` (keys prefixed `pofik:v1:`). Stored data
  is sanitized on hydrate (`sanitizeSettings`, `sanitizeHints`, `sanitizeDaily`,
  `isAchievementId`, `sanitizeLook`, `sanitizeStats`, `sanitizeMissions`, `sanitizeStreak`,
  `sanitizeDecor`), so a broken or old entry can't stop the boot; keep that when adding
  persisted fields. `record(event)` turns the game's progress events into stats,
  mission progress and secret unlocks; toasts are typed (achievement, mission, secret, decor).

### Simulation

- `Game.frame` hands the frame time to `StepClock.advance`, which splits it into equal
  sub-steps of at most 1/120 s, applies hit-stop and the debug time scale, and calls
  `step(dt)`. `renderFrame` runs once per frame. Time-dependent logic belongs in `step`
  using its `dt`. Pausing stops the Pixi ticker entirely.
- Taps are buffered (`pendingTap`, `CONFIG.tongue.inputBuffer`) and consumed inside the
  step, not in the pointer handler.
- Game code works in world units: fixed width 400, height 700 to 900 depending on aspect.
  `computeLayout` / `toWorld` in `layout.ts` convert from CSS pixels.
- Determinism (the daily challenge and friend challenges depend on it): `Swarm` keeps one
  spawn stream per timed kind, reseeded from the run seed (`Swarm.reseed`), so the order
  kinds come due in never changes their numbers. Spawn timers keep their overshoot, so
  spawn times don't drift with the frame rate. Each insect reseeds its own stream and
  jitter from its spawn seed, never from the pooled instance. `fishRng` and `heronRng`
  drive the fish and the heron, one stream each, and the fish draws the same numbers
  whether or not it finds prey; the weather and wind side come from `pickWeather` /
  `windSide` (own generators); `fxRng` covers effects, attract mode and frenzy spawns
  (`Swarm.spawnExtra`). Never draw from these for anything else, keep `Swarm.spawnTick`
  drawing the same numbers per attempt whether or not the spawn is capped, append new
  kinds at the end of `TIMED`, and keep spawns and flight independent of player settings
  (decorations, contrast: the lantern is scenery, moths circle the moon). Run-time
  effects use `runTime`, not `time`. Otherwise every player's daily run changes.
- Tunables live in `src/game/config.ts` (`CONFIG`); put new numbers there, not inline in
  entities. Pure logic (difficulty ramp, hunger, combos, sky phase) lives in `rules.ts`
  and is covered by `rules.test.ts`. Keep testable logic out of Pixi classes, since tests
  can't construct them.
- Entities (`Pofik`, `Tongue`, `Insect`, `Swarm`) own Pixi containers and are drawn with
  `Graphics`. Motion is damped springs (`lib/spring.ts`); the tongue is a Verlet rope.
  `Swarm` pools insects per kind.

### Art, sound, text

- No image or audio assets. Game colors come from `PALETTE` (`game/draw/palette.ts`),
  mirrored by hand in `app/styles/tokens.css`; change both together.
- Hats are shape data (`game/draw/hats.ts`) drawn by both Pixi and the SVG `PofikFace`,
  so the wardrobe preview matches the game.
- Sounds are synthesized (`audio/sfx.ts`, `audio/synth.ts`). The game only knows the
  `SoundSink` interface in `Game.ts`; a new sound is added there and implemented in `sfx`.
- i18n: `i18n/en.ts` defines the keys (`MessageKey`); `tr.ts` must cover every key with
  the same `{placeholders}` (enforced by `i18n.test.ts`). React uses `useT()` so it
  re-renders on language change; game code uses `t()`, which reads a module-level current
  language. Key patterns: `ach.<id>.title` / `ach.<id>.desc`, `skin.<id>`, `hat.<id>`.

### Adding content

- Achievement: add the id to `ACHIEVEMENTS` (`game/achievements.ts`), add its `ach.*`
  strings in both languages, unlock it from `Game` with `this.achieve(id)`.
- Skin or hat: `game/cosmetics.ts` (with `unlockAt` best score), shape data in
  `game/draw/hats.ts` for hats, `skin.*` / `hat.*` strings.
- Insect kind: `CONFIG.prey` / `insects` / `spawn`, `Difficulty` and `difficulty()` in
  `rules.ts`, `ATTRACT_RULES` in `Game.ts`, `modeDifficulty` in `modes.ts` (if it is a
  hazard or power-up), `Swarm` pools and timed kinds (append to `TIMED`), `Insect` flight
  table, drawing and `HAZARDS`, the `PREY` lists in `progress.ts` and `Stats.tsx`, and
  `insect.*` strings. The `Record<InsectKind, ...>` types flag most missing spots.
- Mission: add to `MISSIONS` in `game/missions.ts` (the list repeats with bigger targets),
  a `mission.*` string in both languages, and a `measure` case for a new goal type.
- Secret look: a skin or hat with `secret`, a `SecretId`, a `secret.*` hint string, and
  the unlock in `useAppStore` (`unlockSecret`).
- Decoration: `DECOR` in `cosmetics.ts` (with its mission count), drawing in
  `Pond.buildDecor`, art in `ui/decorArt.ts`, `decor.*` strings.

### Platform seams

`src/platform/` (storage, haptics, lifecycle, monetization, share, wake lock, app badge,
notifications) wraps the browser APIs and their Capacitor plugins. Keep new device APIs
behind it. Each seam picks its implementation with `isNative` (`platform/native.ts`,
`Capacitor.isNativePlatform()`), so the web bundle carries the plugin stubs but never calls
them. In the app: storage is Capacitor Preferences (async, so `KeyValueStore` loads
everything in `init()` and writes in the background), haptics, share, keep-awake,
`@capacitor/app` pause/resume next to `visibilitychange`, and local notifications for the
daily reminder (permission asked when the first one is scheduled). `notifications` is a
no-op on the web and the badge a no-op in the apps.
Android's back button goes through `watchBackButton` to `actions.back`, which pauses a run,
closes menus or leaves the game-over screen, and sends the app to the background at the title
and on the pause menu (the run stays paused).
Links shared from the apps use `WEB_URL`, since their own origin is local.
The monetization provider is picked from `?ads=`, else mock in dev and the no-op provider
in production (the apps included).

### Deploy constraints

Production is `pofik.beratbayram.com`, its own Vercel project served from the domain
root. Vite `base` and the service worker scope are both `/`; `vercel.json` only sets cache
headers. Vercel Web Analytics is mounted once in `src/app/App.tsx`, web only; it reports to
the Vercel origin, which the app doesn't have.

The Android app (`com.beratbayram.pofik`) is built with `vite build --mode native`: relative
paths, the PWA plugin disabled (no service worker), output in `dist-native/`, which is
`webDir` in `capacitor.config.ts`. `android/` is committed; `cap sync` copies the web build
and plugin list into it, so run `pnpm android:sync` after web changes or adding a plugin.
Native tweaks live there: portrait lock (with `android:appCategory="game"`, without which
Android 16+ ignores the lock on tablets and foldables) and the removed `SCHEDULE_EXACT_ALARM` in
`AndroidManifest.xml`, immersive system bars in `MainActivity.java` (with
`SystemBars.hidden` in the Capacitor config), the splash colors in `styles.xml`, the
notification icon `drawable/ic_stat_pofik.xml`. The launcher icons in `res/mipmap-*` were
rendered from `public/pofik.svg`; re-render them if the icon changes.

The iOS app (same bundle id) wraps the same `dist-native/` build. `ios/` is committed, the
synced web build and generated config inside it are not; run `pnpm ios:sync` after web
changes, adding a plugin, or a fresh `pnpm install` (sync rewrites the plugins'
`Package.swift` files in `node_modules` to point at `ios/App/CapApp-SPM/symlinks/`).
`CapApp-SPM/Package.swift` is generated; don't edit it. The template is SwiftUI
(`App.swift` hosts `CAPBridgeViewController` through `CapacitorView`), so full screen is
set there with SwiftUI modifiers rather than through `SystemBars`. Other native tweaks:
iPhone portrait lock (iPads keep all four orientations through the `~ipad` key),
`CFBundleLocalizations` (en, tr; WKWebView's `navigator.language` follows the app's
localizations, not the device's) and `ITSAppUsesNonExemptEncryption` in `Info.plist`; the
launch screen (`LaunchScreen.storyboard`, the Android splash color and the frog from
`Splash.imageset`); `PrivacyInfo.xcprivacy`, which declares the `UserDefaults` use behind
Preferences. The app icon (`AppIcon.appiconset`, 1024 px, no alpha) and launch images were rendered from
`public/pofik.svg`; re-render them if the icon changes. A new required-reason API in a
plugin goes into the privacy manifest.

## Conventions

- Prettier: no semicolons, single quotes, trailing commas, print width 100.
- TypeScript is strict with `verbatimModuleSyntax` (use `import type`) and
  `erasableSyntaxOnly` (no enums, namespaces or constructor parameter properties; classes
  declare and assign fields explicitly).
- Comments are short English doc comments that explain intent, matching existing code.
