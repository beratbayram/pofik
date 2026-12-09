# TODO

Open work for the Android app. Parked feature ideas live in `IDEAS.md`.

## Before the first Play Store release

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

## After that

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
- [ ] **iOS.** `@capacitor/ios`, `cap add ios`, and the same native tweaks (portrait,
      status bar, icons, splash).
