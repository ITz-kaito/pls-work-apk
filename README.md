# Tekken 6 (Android)

Launcher with PPSSPP v2.0.2 built into the same APK. Bring your own legally dumped PSP ISO/CSO; no game is included.
**Status: never built as an APK and never tested on a phone.**

## Build on GitHub
1. Create a new **private** repository.
2. With GitHub Desktop: File > Add local repository > this folder > create the repository > Publish (private).
   `.github/workflows/android.yml` must be in the repository, and `package.json` at its top level.
3. Open the repository's **Actions** tab. "Android APK" starts on push (or choose **Run workflow**).
4. Success: download the `tekken6-apk` artifact, unzip it, copy the APK to your 64-bit phone and install it.
5. Failure: download the `build-log` artifact and read the first lines containing `error`, `FAILED` or `What went wrong`.
   If there is no artifact, the failing step's log on the Actions page has the message.

## After the build
- `tekken6-apk`: the ARM64 APK for your phone.
- `launch-test` job: opens the app, crash screen and engine on an x86_64 emulator. It does not test a game or ARM64.
  Its `launch-results` artifact holds the log and screenshots.
- If the app closes on your phone, open **Tekken 6 Crash Report** (second icon) and share the text.

## Build locally (optional)
Android Studio SDK, JDK 17, Node 22, Git, NDK 29.0.14206865, CMake 3.22.1.

    npm ci
    bash scripts/fetch-ppsspp.sh
    npx expo prebuild -p android
    cd android && ./gradlew assembleRelease

## Using it
Add Game Files, then Start Game. The menu button (top centre) opens PPSSPP's pause menu; its Settings has controller
mapping (with restore defaults), the touch layout editor and all graphics options. Hold the arrow button to fast-forward.

The red layout is written on the first launch only. Uninstalling the app deletes saves.
The APK is signed with the template debug key: for testing, not for publishing. A later build from another machine
may require uninstalling first.

## Licence
PPSSPP is GPL 2.0 or later (LICENSE-PPSSPP.txt, NOTICE.md). If you share the APK you must also provide the source.
