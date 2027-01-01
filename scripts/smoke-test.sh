#!/usr/bin/env bash
# On the running x86_64 emulator: open the app, the crash report screen and the PPSSPP engine.
set -u
APP=com.anonymous.tekken6mobile
trap 'adb logcat -d -b main,system,crash > logcat.txt' EXIT
adb logcat -G 16M
adb install -r android/app/build/outputs/apk/release/app-release.apk || exit 1
adb logcat -c
failed=0

check() { # name, activity, process, seconds
  adb shell am start -W -n "$APP/$2"
  sleep "$4"
  adb exec-out screencap -p > "screen-$1.png"
  if adb shell pidof "$3" > /dev/null; then
    echo "PASS $1: $3 is running"
  else
    echo "FAIL $1: $3 is not running"
    failed=1
  fi
}

check launcher .MainActivity "$APP" 45
check report expo.modules.ppsspp.CrashReportActivity "$APP:report" 10
# The engine screen is not exported, so starting it from the shell needs root (available on this emulator).
adb root && adb wait-for-device && sleep 5
check engine org.ppsspp.ppsspp.PpssppActivity "$APP:emulator" 45

if adb logcat -d -b crash | grep -q "$APP"; then
  echo "FAIL: the crash log mentions the app"
  adb logcat -d -b crash | head -150
  failed=1
fi
exit $failed
