# Lanternstay for Android

The Lanternstay web app packaged as an Android app that works offline. It reuses the screens, booking rules, database schema and images of the web project; the database runs inside the app and stays on the phone.

## Install

Copy [`Lanternstay.apk`](Lanternstay.apk) to an Android 7 or newer phone with an up-to-date Android System WebView (version 111 or later), open it, and allow installing from that source. Demo account: `demo@lanternstay.test` / `DemoStay2027!`. Test cards: `4242 4242 4242 4242` (succeeds), `4000 0000 0000 0002` (declined).

## Build

This folder sits inside the web project. Run `npm ci` in the project root and in this folder, install the Android SDK (platform 36) and Java 21, then in this folder run `npm run build`, `npx cap sync android`, and `./gradlew assembleDebug` inside `android/`.

## Differences from the website

- No server: accounts and bookings exist only on this phone, so two phones do not share availability.
- The destination field is a picker, and there is no "Print confirmation" button.
- Signed with a debug key: suitable for installing by hand, not for Google Play.

## Testing

`node test.mjs` runs the booking journey against the app bundle in a phone-sized desktop browser. **The APK has not been run on an Android device or emulator.**

## How it was made

Claude Code with Claude Sonnet, 2026-12-27. Owner's prompts: "can you create an apk?" and "they just asked for an apk, we can do the latter i guess".
