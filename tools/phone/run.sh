#!/bin/bash
# Runs the real app on an emulated phone: file restore, logging, Google-style backup, deleting the app and getting everything back.
set -u
PKG=com.monkage.topset; APK=app-test.apk; OUT=$PWD/phone-out; mkdir -p "$OUT"; FAIL=0
export MAESTRO_CLI_NO_ANALYTICS=1 PATH="$PATH:$HOME/.maestro/bin"
ok() { if [ "$1" = 0 ]; then echo "PASS  $2" | tee -a "$OUT/result.txt"; else echo "FAIL  $2" | tee -a "$OUT/result.txt"; FAIL=1; fi; }
flow() { local f=$1 name=$2; shift 2; (cd "$OUT" && timeout 300 maestro test "$@" "$ROOT/tools/phone/$f") > "$OUT/$f.log" 2>&1; local r=$?; [ $r = 0 ] || { tail -25 "$OUT/$f.log"; adb exec-out screencap -p > "$OUT/failed-$f.png"; }; adb logcat -d | grep -E 'ReactNativeJS|AndroidRuntime' | cut -c1-400 | tail -60 > "$OUT/$f.logcat.txt"; ok $r "$name"; }
ROOT=$PWD
encrypted() { adb shell settings put secure backup_local_transport_parameters "'is_encrypted=$1'"; }
adb logcat -G 16M; adb logcat -c
adb logcat -v time 2>/dev/null | grep --line-buffered -vE 'Maestro|UiDevice|AccessibilityNodeInfo' | cut -c1-500 > "$OUT/device.log" &
adb shell settings put global hide_error_dialogs 1
sleep 20
npx tsx tools/phone/seed.ts /tmp/topset-test.json && adb push /tmp/topset-test.json /sdcard/Download/topset-test.json
adb shell content call --method scan_volume --uri content://media --arg external_primary >/dev/null 2>&1
adb shell bmgr enable true; adb shell settings put secure backup_auto_restore 1
adb shell bmgr transport com.android.localtransport/.LocalTransport
adb install "$APK"; ok $? "installs"
flow 1-restore-file.yaml "opens, asks to agree, restores a backup file"
for i in 1 2 3; do adb exec-out screencap -p > "$OUT/after-$i.png"; sleep 4; done
adb shell dumpsys activity activities | grep -E 'Hist|topResumed|mLastPaused' | head -20 > "$OUT/activities.txt"
flow 2-log-set.yaml "starts a workout and logs a set"
flow 3-backup-page.yaml "a copy on the same phone does not count as backed up" -e STEP=1 -e EXPECT='Not backed up'
encrypted true; adb shell bmgr backupnow $PKG | tee "$OUT/backup.txt"; grep -q "$PKG with result: Success" "$OUT/backup.txt"; ok $? "Android backs it up when encrypted"
flow 3-backup-page.yaml "the app knows it was backed up" -e STEP=2 -e EXPECT='Backed up'
adb uninstall $PKG; adb install "$APK"; sleep 5
flow 4-welcome-back.yaml "after deleting and reinstalling, everything is back"
adb shell bmgr wipe com.android.localtransport/.LocalTransport $PKG
encrypted false; adb shell bmgr backupnow $PKG | tee "$OUT/backup-plain.txt"
adb uninstall $PKG; adb install "$APK"; sleep 5
flow 5-empty.yaml "without a screen lock nothing is sent to the cloud"
adb logcat -d -s AndroidRuntime:E ReactNativeJS:V ExpoModulesCore:V DocumentsUI:W BackupManagerService:V FullBackup:V BackupXmlParserLogging:V > "$OUT/logcat.txt"
! grep -q "FATAL EXCEPTION" "$OUT/logcat.txt"; ok $? "no crashes"
find ~/.maestro/tests -name '[01][0-9]-*.png' -exec cp {} "$OUT" \; 2>/dev/null; ls ~/.maestro/tests/* | head -40
exit $FAIL
