# TODO

Open work for the Android and iOS apps. Parked feature ideas live in `IDEAS.md`.

## Android

### Before the first Play Store release

- [ ] **Build and try it on a phone.** Install Android Studio (it brings JDK 21 and the
      Android SDK), run `pnpm android:open`, and check on a real device: full screen with the
      bars hidden, safe areas around a camera cutout, the splash, the back button in every
      screen, haptics, the share sheet, the screen staying on in a run, progress surviving an
      app restart, and live reload (`cap run android --url ...`).
- [ ] **Daily reminder.** Finish a daily and check that the permission prompt shows, that
      the notification arrives the next day around 18:00 without the exact-alarm permission,
      and how the frog notification icon looks.
- [ ] **Signing.** Create an upload key, keep it out of the repo, and add a release signing
      config to `android/app/build.gradle`.
- [ ] **Versioning.** Set `versionCode` and `versionName` in `android/app/build.gradle`, and
      decide how they follow `package.json`.
- [ ] **App Bundle.** Build a signed `.aab` from Android Studio and test it through Play's
      internal testing track.
- [ ] **Play Console listing.** 512 px icon, 1024 x 500 feature graphic, phone screenshots,
      short and full descriptions in English and Turkish, content rating, data safety form
      and a privacy policy URL.

### After that

- [ ] **Challenge links open the app.** Android App Links for `pofik.beratbayram.com`: an
      `autoVerify` intent filter in `AndroidManifest.xml`, `.well-known/assetlinks.json` on
      the site with the signing key's fingerprint, and an `appUrlOpen` listener that reads
      `?challenge=` like `main.tsx` does.
- [ ] **Ads and purchases.** A `Monetization` provider for the app: an ad SDK for the
      rewarded continue and interstitials, and Play Billing for remove-ads. The app ships the
      no-op provider until then.
- [ ] **Reminder permission timing.** It is asked right after the first finished daily.
      Consider explaining it first, or a reminder switch in the settings.
- [ ] **Themed icon.** A monochrome layer in `mipmap-anydpi-v26` for Android 13+ themed
      icons.
- [ ] **Template leftovers.** Remove or move the example tests in
      `android/app/src/test` and `src/androidTest` (package `com.getcapacitor.myapp`).

## iOS

### Before the first App Store release

- [ ] **Try it on an iPhone.** It builds and runs in the simulator (Xcode 27.2, iOS 27.2):
      no status bar, safe areas around the Dynamic Island, portrait lock, a run pausing in
      the background and the Turkish UI on a Turkish device all work there. Still to check
      on a phone: the home indicator fading out and edge swipes needing a second try
      (`App.swift`), the launch screen, haptics, the share sheet (and its popover on an
      iPad), the screen staying on in a run, progress surviving an app restart, and sound
      after the first tap and after coming back from the background.
- [ ] **Daily reminder.** Finish a daily and check the permission prompt and that the
      notification arrives the next day around 18:00.
- [ ] **Signing.** Join the Apple Developer Program, register `com.beratbayram.pofik`, and
      pick the team under Signing & Capabilities (automatic signing).
- [ ] **Versioning.** Set `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` in the Xcode
      project (1.0 and 1 for now), and decide how they follow `package.json` and Android's
      `versionName` / `versionCode`.
- [ ] **iPad.** The app is universal, so the listing needs iPad screenshots. It turns to
      landscape there and fills the screen, which looks fine in the simulator but was never
      tuned for it. Keep it, lock iPads to portrait in `UISupportedInterfaceOrientations~ipad`,
      or set `TARGETED_DEVICE_FAMILY` to iPhone only.
- [ ] **TestFlight.** Archive in Xcode, upload, and test through TestFlight.
- [ ] **App Store Connect listing.** Screenshots for the largest iPhone (and iPad if kept),
      descriptions in English and Turkish, age rating, App Privacy answers matching
      `PrivacyInfo.xcprivacy` (no data collected), and a privacy policy URL.

### After that

- [ ] **Challenge links open the app.** Universal Links for `pofik.beratbayram.com`: the
      Associated Domains capability (`applinks:pofik.beratbayram.com`),
      `.well-known/apple-app-site-association` on the site with the team id, and the same
      `appUrlOpen` listener as on Android.
- [ ] **Ads and purchases.** An ad SDK and StoreKit for remove-ads in the app's
      `Monetization` provider, plus the tracking prompt and privacy manifest entries the ad
      SDK needs.
- [ ] **Dark and tinted icons.** The iOS 18+ variants in `AppIcon.appiconset`.

## Both apps

- [ ] **keep-awake for Capacitor 9.** `@capacitor-community/keep-awake` 8.0.1 is the latest
      and is built for Capacitor 8, so `cap sync` warns on both platforms. Update it once a
      Capacitor 9 release is out, or replace it if it falls behind.
