# Pofik

A portrait, mobile-first web game. Pofik is a chubby frog on a lily pad: tap anywhere
and his springy tongue shoots there. Flies fill his belly, bees sting. The belly drains
over time and the run ends when it is empty.

Rare golden flies, zig-zagging dragonflies and (once the sky turns to night) fireflies and
moths are worth more, and quick catches build a combo multiplier. Wasps chase the tongue,
spiders hang on sticky silk, ladybugs taste bitter, a fish snatches low flyers and a
heron's shadow means "hold still". Power-up beetles, bullseyes, matching sets and a burp
meter add to the score; each run has its own weather.

Besides the classic mode there are a Zen pond, a 60 second Rush and a Sharpshooter mode,
a daily challenge with a streak and a shareable result, friend challenges by link,
missions, lifetime stats, skins and hats (some secret), pond decorations, achievements,
synthesized music that follows the combo, and a Turkish and English UI.

Built with React, PixiJS and TypeScript. Ships as an installable, offline-capable PWA, and
as Android and iOS apps built from the same code with Capacitor (see below).

## Getting started

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5173/`. `pnpm dev` also listens on your LAN, so you can open the
printed `Network` URL on a phone on the same Wi-Fi. That is the best way to judge feel,
sound and haptics.

| Script              | What it does                                                  |
| ------------------- | ------------------------------------------------------------- |
| `pnpm dev`          | Dev server with HMR (LAN accessible)                          |
| `pnpm build`        | Type-check, production build, service worker                  |
| `pnpm preview`      | Serve the production build (LAN accessible)                   |
| `pnpm typecheck`    | `tsc -b`                                                      |
| `pnpm lint`         | oxlint                                                        |
| `pnpm format`       | Prettier                                                      |
| `pnpm test`         | Vitest (rules, progress, store, sharing, i18n, platform, lib) |
| `pnpm android:sync` | Build the app's web bundle and copy it into `android/`        |
| `pnpm android:open` | Open the Android project in Android Studio                    |
| `pnpm android:run`  | Build the app and install it on a connected phone/emulator    |
| `pnpm ios:sync`     | Build the app's web bundle and copy it into `ios/`            |
| `pnpm ios:open`     | Open the iOS project in Xcode                                 |
| `pnpm ios:run`      | Build the app and install it on an iPhone or simulator        |

### URL flags

| Flag         | Effect                                                             |
| ------------ | ------------------------------------------------------------------ |
| `?debug`     | FPS and state line, hitboxes, insect zone, `window.__pofik` handle |
| `?slow=0.25` | Slow motion, for reviewing animation timing                        |
| `?seed=42`   | Deterministic insect spawns                                        |
| `?time=100`  | Start every run at this many seconds (difficulty, dusk and night)  |
| `?ads=mock`  | Fake rewarded/interstitial ads (default in dev)                    |
| `?ads=none`  | No ads (default in production)                                     |

A shared challenge link adds `?challenge=<seed>.<score>`; the game keeps it for the title
screen and removes it from the address.

## How it is put together

```
src/
  app/        React: screens, HUD, stores, styles, the Pixi host component
  game/       Pixi game: Game loop, entities, effects, background, rules, config
  audio/      Web Audio engine and synthesized sound recipes (no audio files)
  platform/   Storage, haptics, lifecycle, share, reminders, ads: web and Capacitor versions
  i18n/       English and Turkish strings, shared by the UI and the game
  lib/        Springs, noise, RNG, math
```

- **React never renders per frame.** The game runs its own loop in Pixi and talks to
  React through events (`caught`, `stung`, `runOver`) and a small HUD store. The hunger
  bar subscribes outside React and writes CSS variables directly.
- **Fixed sub-steps.** Each frame is split into steps of at most 1/120 s, so springs and
  collisions behave the same at 60, 90 or 120 Hz. Hit-stop freezes the simulation for a
  few milliseconds on impacts.
- **Springs everywhere.** The tongue tip, Pofik's squash and stretch, lean, eyes, belly
  and most reactions are damped springs (`src/lib/spring.ts`). The tongue body is a short
  Verlet rope so fast shots whip and curve.
- **All art is code.** Pofik, insects and the pond are drawn with Pixi Graphics; the UI
  uses the same palette (`src/game/draw/palette.ts`, mirrored in `tokens.css`).
- **All sound is synthesized** with oscillators and filtered noise
  (`src/audio/sfx.ts`). The nearest fly and bee each drive a quiet, panned buzz. The
  music (`src/audio/music.ts`) is made up on the fly: pad and bass always play, and
  percussion, melody, arpeggio and sparkles join as the combo climbs. Rain and wind have
  their own loops (`src/audio/weather.ts`).

### Tuning

Gameplay and feel numbers live in `src/game/config.ts`: hunger drain, points and food per
insect, combo window and steps, sting and bite penalties, spawn curves for every insect,
power-up durations, burp, set and bullseye bonuses, fish and heron timing, weather odds,
the day to night timeline, tongue springs, shake and hit-stop strengths. Mode rules are in
`src/game/modes.ts`. The difficulty curve is in `src/game/rules.ts` and covered by tests.
Skin and hat unlock scores are in `src/game/cosmetics.ts`.

### Progress and content

- **Combos.** Insects caught in quick succession (a multi-catch counts all at once) build a
  x2 to x5 score multiplier. The combo clock pauses while the tongue is out; a miss or a
  sting ends it.
- **Bonuses.** Three of the same insect in a row is a set; a dead-center hit is a
  bullseye; food eaten on a full belly fills a burp meter, and a full meter's burp sends
  every hazard away. Power-up beetles give a fly frenzy, a slow-motion cold snap or double
  points for a few seconds.
- **Modes** (`src/game/modes.ts`). Classic; Zen pond (no hazards, hunger or score); Rush
  (60 seconds, stings cost points); Sharpshooter (classic plus three hearts, every miss
  costs one). Rush and Sharpshooter keep their own best scores.
- **Daily challenge.** A run seeded from the local date (`src/game/daily.ts`). Each insect
  kind has its own spawn stream seeded from the run seed, and every spawn attempt draws the
  same numbers whether or not it is capped, so everyone gets the same insects in the same
  places regardless of frame rate or how they play. Pond events (fish, heron) and the
  weather come from the seed too, through their own generators; effects use a separate
  stream. No continue on daily runs. Finishing dailies on consecutive days builds a streak,
  and the result can be shared as a spoiler-free emoji line.
- **Friend challenges.** After a classic run the share button makes a link with that run's
  seed and score (`src/app/sharing.ts`); opening it offers the same run with the score to
  beat.
- **Missions** (`src/game/missions.ts`): three active goals from an endless list, counted
  in every mode but Zen. Finished missions unlock pond decorations (cattails, a lantern,
  a score sign). They are scenery only, so seeded runs play the same with or without them.
- **Lifetime stats** (`src/game/progress.ts`): insects per kind, ouches, play time, bests.
  The game reports run events through `GameOptions.progress`; the app keeps stats,
  missions and secret looks in its store.
- **Achievements** are listed in `src/game/achievements.ts`. The game unlocks them through
  `GameOptions.achievements`; the app stores them and shows a toast.
- **Skins and hats.** Hats are plain shape data (`src/game/draw/hats.ts`) drawn by both Pixi
  and the SVG face in the UI, so the wardrobe previews match the game. Three looks are
  secret, unlocked by playing after midnight, tickling Pofik 50 times and a run of 20
  catches without a miss.
- **Languages.** `src/i18n/en.ts` defines the keys; `tr.ts` must cover all of them (a test
  checks this, placeholders included). The language follows the device until the player
  picks one with the EN/TR button.

## Mobile notes

- iOS only allows audio after a tap, so the audio context unlocks on the first gesture.
- The Vibration API exists on Android browsers only. The vibration toggle is hidden where
  it is unsupported; the Android and iOS apps use native haptics.
- Portrait only. Phones held sideways see a "turn your phone" overlay and the game pauses.
- The game pauses automatically when the tab or app goes to the background.
- The screen stays on during a run (Screen Wake Lock, where supported).
- Installed PWAs show an icon badge while today's daily is waiting (Badging API, where
  supported).
- On desktop the game is shown in a phone-shaped frame.

## Deploying to pofik.beratbayram.com

Pofik is its own Vercel project, served from the root of `pofik.beratbayram.com`.
Assets are built with `base: '/'` and the service worker covers the whole domain.
`vercel.json` sends hashed assets with a one-year immutable cache and keeps `sw.js`
uncached. Page views are counted with Vercel Web Analytics (`<Analytics />` in
`src/app/App.tsx`); it only reports once Analytics is enabled on the Vercel project.

One-time setup:

1. Push this repo to GitHub.
2. In Vercel, import it as a new project named `pofik`. Framework, build command and
   output directory come from `vercel.json`; nothing to change.
3. Add `pofik.beratbayram.com` as a domain on the project and create the DNS record
   Vercel shows for it.

After that, every push to this repo's production branch updates the game.

## Android app (Capacitor)

The Android project lives in `android/` (app id `com.beratbayram.pofik`). It wraps the same
web build, made with `vite build --mode native`: relative paths, no service worker, output
in `dist-native/`.

You need Android Studio (it brings the JDK 21 and Android SDK the build uses). Then:

```bash
pnpm android:sync   # after every web change
pnpm android:open   # build, run and sign from Android Studio
```

or `pnpm android:run` to pick a connected phone or emulator from the terminal. For quick
iteration, keep `pnpm dev` running and load it in the app over USB with
`pnpm exec cap run android --url http://localhost:5173 --forwardPorts 5173:5173`
(Ctrl+C reverts the live-reload config).

What differs from the web build, all behind `src/platform/`:

- Progress is saved in Capacitor Preferences instead of `localStorage`.
- Haptics, the share sheet and keeping the screen on use their Capacitor plugins.
- Shared challenge links point to `pofik.beratbayram.com`.
- The back button pauses a run, closes menus, and at the title or the pause menu sends
  the app to the background (a paused run stays paused).
- After a daily challenge the app schedules a reminder for the next day (it asks for the
  notification permission the first time).
- The app is locked to portrait and runs full screen; a swipe from the edge shows the
  system bars for a moment.
- No web analytics and no service worker update banner.

What is left before a Play Store release (signing, versioning, the store listing) and
after it is listed in `TODO.md`.

## iOS app (Capacitor)

The iOS project lives in `ios/` (bundle id `com.beratbayram.pofik`) and wraps the same
`dist-native/` build as the Android app. It uses Swift Package Manager, so there is no
CocoaPods step.

You need Xcode. Then:

```bash
pnpm ios:sync   # after every web change, and once after a fresh pnpm install
pnpm ios:open   # build, run and sign from Xcode
```

or `pnpm ios:run` to pick a simulator or connected iPhone from the terminal. For quick
iteration, keep `pnpm dev` running and use `pnpm exec cap run ios --url http://localhost:5173`
on a simulator (on an iPhone, your Mac's LAN address instead of `localhost`).

Besides what the Android app does differently from the web build (native storage, haptics,
share sheet, screen kept on, daily reminder, shared links pointing to the website), on iOS:

- The game runs full screen: no status bar, the home indicator fades out, and a swipe from
  the top or bottom edge only shows the system's grabber the first time, so fast taps near
  the edges don't leave the game (`ios/App/App/App.swift`).
- iPhones are locked to portrait. iPads turn freely (`UISupportedInterfaceOrientations~ipad`)
  and the game fills the whole screen there; the phone-shaped frame is for desktop browsers
  only.
- The launch screen is the frog on the sky color, like the Android splash.
- There is no back button: a run pauses from the pause button or when the app goes to the
  background.
- `PrivacyInfo.xcprivacy` declares the one required-reason API the app uses (`UserDefaults`,
  behind Preferences) and no data collection.

What is left before an App Store release is listed in `TODO.md`.

## Ads and purchases

`src/platform/monetization/` defines the interface the game uses: gameplay start/stop,
a rewarded "continue" on the game-over screen (once per run), a frequency-capped
interstitial between runs, and a remove-ads entitlement. The web build and the apps ship
the no-op provider, so none of this shows up for players yet.
