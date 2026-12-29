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
# An Excel file with thousands of lines. The file screen ignores the test tool's taps, so that one goes through adb.
excel() {
  npx tsx tools/phone/excel.ts /tmp/workouts.xlsx && adb push /tmp/workouts.xlsx /sdcard/Download/workouts.xlsx; adb shell content call --method scan_volume --uri content://media --arg external_primary >/dev/null 2>&1
  flow 2c-excel.yaml "opens the file screen for a spreadsheet"
  local nth=$1; for try in 1 2 3 4; do picking || break; XY=$(adb exec-out uiautomator dump /dev/tty 2>/dev/null | grep -oE 'text="workouts.xlsx"[^>]*bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | head -1 | grep -oE '[0-9]+' | tail -4 | tr '\n' ' '); set -- $XY; [ $# = 4 ] && adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); sleep 3; done
  T0=$(date +%s); for i in $(seq 40); do adb exec-out uiautomator dump /dev/tty 2>/dev/null | grep -q "Check it first" && break; sleep 1; done; echo "read within $(($(date +%s)-T0+3)) s of the tap" | tee -a "$OUT/result.txt"
  flow 2d-excel-in.yaml "a big Excel file is read and saved, its unit can be changed and changed back, and it comes out again" -e NTH="$nth"
}
picking() { adb shell dumpsys activity activities | grep -q "topResumedActivity=.*PickActivity"; }
if [ -f tools/phone/QUICK ]; then adb shell settings put global animator_duration_scale 0; (npm i --no-save @electric-sql/pglite >/dev/null 2>&1; TOPSET_ROOT=1 nohup node server/local.mjs > "$OUT/server.txt" 2>&1 &); for i in $(seq 40); do sleep 2; curl -fsS -X POST http://127.0.0.1:5544/rest/v1/rpc/ping -d '{}' >/dev/null 2>&1 && break; done; adb reverse tcp:5544 tcp:5544
  flow 2a-fresh.yaml "a fresh start"; sleep 6; node tools/phone/count.mjs 1 1; ok $? "a new phone is counted once, as new and as an Android phone"
  adb shell am force-stop $PKG; adb shell am start -n $PKG/.MainActivity >/dev/null; sleep 12; node tools/phone/count.mjs 1 1; ok $? "opening it again the same day adds nothing"
  excel 0; flow 8-gym.yaml "picks a gym and adds a split made for it"; flow 8b-google.yaml "opens the phone's own Google account screen, then makes an account"; flow 8c-google-back.yaml "an empty phone gets the account back with Google"
flow 8d-replace.yaml "replacing an exercise also changes the workout that is running"; find ~/.maestro/tests -name '[16][0-9]*-*.png' -exec cp {} "$OUT" \; 2>/dev/null; exit $FAIL; fi
# A first start can be slow, so it is tried several times, with and without animations.
SEEN=0; for try in 1 2 3 4 5 6; do adb shell settings put global animator_duration_scale $((try % 2)); adb shell pm clear $PKG >/dev/null; sleep 2; adb shell am start -n $PKG/.MainActivity >/dev/null; HIT=0; for look in 1 2 3 4 5 6; do sleep 5; adb exec-out uiautomator dump /dev/tty 2>/dev/null | grep -q "Read the terms" && { HIT=1; break; }; done; [ $HIT = 1 ] && SEEN=$((SEEN+1)) || adb exec-out screencap -p > "$OUT/blank-$try.png"; done
adb shell settings put global animator_duration_scale 0; echo "first screen seen $SEEN of 6 times"; [ $SEEN = 6 ]; ok $? "the first screen shows up on every fresh start ($SEEN of 6)"
adb shell pm clear $PKG >/dev/null
flow 1-restore-file.yaml "opens, asks to agree, restores a backup file"
# The file screen ignores the test tool's taps, so these go through adb.
for try in 1 2 3 4; do picking || break; sleep 3; if [ $((try % 2)) = 1 ]; then adb shell input tap 400 640; else adb shell input swipe 400 640 402 641 90; fi; sleep 3; done
adb exec-out screencap -p > "$OUT/after-pick.png"
flow 1b-restored.yaml "the workouts are in, and an import in the wrong unit is noticed and fixed"
flow 2-log-set.yaml "starts a workout and logs a set"
flow 2b-finish.yaml "finishes and saves the workout"
sleep 12; adb shell cat /sdcard/Download/topset-test.json > /tmp/auto.json; N=$(node -p "JSON.parse(require('fs').readFileSync('/tmp/auto.json','utf8')).sessions.length"); echo "$N workouts in the backup file"; S=$(node -p "JSON.parse(require('fs').readFileSync('/tmp/topset-test.json','utf8')).sessions.length"); [ "$N" = $((S+1)) ]; ok $? "the backup file updates by itself after a workout"
flow 3-backup-page.yaml "a copy on the same phone does not count as backed up" -e STEP=1 -e EXPECT='Not backed up'
BEFORE=$(adb shell stat -c %Y /sdcard/Download/topset-test.json)
flow 3b-save-file.yaml "opens the file screen to choose a place"
AFTER=$(adb shell stat -c %Y /sdcard/Download/topset-test.json); [ "$AFTER" -gt "$BEFORE" ]; ok $? "writes to the backup file it was given"
adb shell cat /sdcard/Download/topset-test.json > /tmp/saved.json; node -e "const d=JSON.parse(require('fs').readFileSync('/tmp/saved.json','utf8')); if(d.app!=='topset'||d.sessions.length<10) process.exit(1); console.log(d.sessions.length,'workouts in the file')"; ok $? "the file is complete"
for try in 1 2 3; do picking || break; XY=$(adb exec-out uiautomator dump /dev/tty 2>/dev/null | grep -oE 'text="SAVE"[^>]*bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | grep -oE '[0-9]+' | tail -4 | tr '\n' ' '); set -- $XY; [ $# = 4 ] && adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); sleep 5; done
adb exec-out screencap -p > "$OUT/after-save.png"; adb shell ls -la /sdcard/Download /sdcard/Documents > "$OUT/files.txt" 2>&1; grep -q "Topset backup" "$OUT/files.txt"; ok $? "makes a new backup file where it is told"
encrypted true; adb shell bmgr backupnow $PKG | tee "$OUT/backup.txt"; grep -q "$PKG with result: Success" "$OUT/backup.txt"; ok $? "Android backs it up when encrypted"
flow 3-backup-page.yaml "the app knows it was backed up" -e STEP=2 -e EXPECT='Backed up'
adb uninstall $PKG; adb install "$APK"; sleep 5
flow 4-welcome-back.yaml "after deleting and reinstalling, everything is back"
# With animations on, as on a real phone.
adb shell settings put global animator_duration_scale 1; adb shell dumpsys gfxinfo $PKG reset >/dev/null
flow 4b-ranks.yaml "ranks, the ladder and the rank-up moment work with animations on"
flow 4c-crew.yaml "the mascots show up and change mood"
flow 4c2-kilos.yaml "kilos, stone, centimetres and miles, and a rank for each muscle"
# Friends and shared splits, against the real server code running on this machine.
(npm i --no-save @electric-sql/pglite >/dev/null 2>&1; TOPSET_ROOT=1 nohup node server/local.mjs > "$OUT/server.txt" 2>&1 &); for i in $(seq 40); do sleep 2; curl -fsS -X POST http://127.0.0.1:5544/rest/v1/rpc/ping -d '{}' >/dev/null 2>&1 && break; done
read -r CODE SPLIT < <(node tools/phone/friend.mjs); echo "group $CODE split $SPLIT"; adb reverse tcp:5544 tcp:5544
flow 4d-friends.yaml "joining, a group, a friend's profile and a fight" -e CODE="$CODE"
# Fight alerts: the app is closed, someone starts a fight, and Android runs the check. The clock is moved so that it is not night.
H=$((14 - 10#$(date -u +%H))); adb shell cmd alarm set-timezone "Etc/GMT$([ $H -gt 0 ] && echo "-$H" || echo "+$((-H))")" >/dev/null 2>&1; echo "phone time $(adb shell date)"
flow 4f-alerts.yaml "turns on fight alerts"
node tools/phone/fight.mjs "$CODE"; sleep 3; adb shell am kill $PKG; sleep 3
adb shell dumpsys jobscheduler | grep -A3 "JOB .*$PKG" > "$OUT/jobs.txt"; JOBS=$(grep "JOB " "$OUT/jobs.txt" | grep -oE "/[0-9]+" | tr -d '/' | sort -u | head -12 | tr '\n' ' '); echo "jobs $JOBS"; grep "JOB " "$OUT/jobs.txt" | head -5
# Closing the app this way counts as a stop by the user: the first run only puts the job back in the queue. So ask again until it is done.
for try in $(seq 1 14); do
  [ $((try % 3)) = 1 ] && for j in ${JOBS:-0}; do adb shell cmd jobscheduler run -f -n androidx.work.systemjobscheduler $PKG "$j"; done
  sleep 5; adb shell dumpsys notification --noredact > "$OUT/alerts.txt"; grep -q "RackHog picked a fight" "$OUT/alerts.txt" && break
done
grep -q "RackHog picked a fight" "$OUT/alerts.txt"; ok $? "with the app closed, the phone says that someone started a fight"
adb shell cmd statusbar expand-notifications; sleep 2; flow 4g-alert-tap.yaml "tapping the alert opens Friends"
adb logcat -d | grep -E "BackgroundTask|WM-Worker|WM-SystemJob|TaskService" | tail -40 | cut -c1-220 > "$OUT/alert-job.txt"; adb shell cmd statusbar collapse; adb shell input keyevent KEYCODE_HOME; sleep 1
flow 4e-code.yaml "a split comes over by code" -e SPLIT="$SPLIT"
# Feedback: sent from the app, read by the one person who may, and an alert when more comes in.
curl -s -X POST http://127.0.0.1:5544/root -d "insert into public.keepers select id from public.profiles where lower(name) = 'gym_tester' on conflict do nothing" >/dev/null
flow 4h-feedback.yaml "sends feedback, and the inbox shows it"
curl -s -X POST http://127.0.0.1:5544/rest/v1/rpc/send_feedback -d '{"p_kind":"idea","p_text":"Make the couch bigger","p_name":"Hamza"}' >/dev/null; adb shell input keyevent KEYCODE_HOME; sleep 2; adb shell am kill $PKG; sleep 3
JOBS=$(adb shell dumpsys jobscheduler | grep "JOB .*$PKG" | grep -oE "/[0-9]+" | tr -d '/' | sort -u | head -12 | tr '\n' ' ')
for try in $(seq 1 14); do
  [ $((try % 3)) = 1 ] && for j in ${JOBS:-0}; do adb shell cmd jobscheduler run -f -n androidx.work.systemjobscheduler $PKG "$j"; done
  sleep 5; adb shell dumpsys notification --noredact > "$OUT/mail.txt"; grep -q "Someone sent feedback" "$OUT/mail.txt" && break
done
grep -q "Someone sent feedback" "$OUT/mail.txt"; ok $? "with the app closed, the phone says that feedback came in"
adb shell cmd statusbar expand-notifications; sleep 2; flow 4i-mail-tap.yaml "tapping that alert opens the inbox"
adb shell cmd statusbar collapse; adb shell input keyevent KEYCODE_HOME; sleep 1
adb shell dumpsys gfxinfo $PKG | grep -E 'Total frames|Janky|percentile' > "$OUT/frames.txt"; adb shell dumpsys meminfo $PKG | grep -E 'TOTAL|Graphics' >> "$OUT/frames.txt"
# The app holds still when the phone says so, as it did above. Now with everything moving, filmed. The test tool waits for a screen to hold still, so these taps go through adb.
for k in animator_duration_scale transition_animation_scale window_animation_scale; do adb shell settings put global $k 1; done
read -r SW SH < <(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1 | tr 'x' ' '); at() { adb shell input tap $((SW*$1/1000)) $((SH*$2/1000)); }
film() { adb shell screenrecord --time-limit 6 --size 540x1200 /sdcard/film.mp4; adb pull /sdcard/film.mp4 "$OUT/$1.mp4" >/dev/null 2>&1; }
adb shell am force-stop $PKG; adb shell am start -n $PKG/.MainActivity >/dev/null; sleep 12; at 700 947; sleep 5; adb shell input swipe $((SW/2)) $((SH*3/4)) $((SW/2)) $((SH/4)) 1500; sleep 3; at 870 779; sleep 8; film film-ranks
for k in animator_duration_scale transition_animation_scale window_animation_scale; do adb shell settings put global $k 0; done
adb shell bmgr wipe com.android.localtransport/.LocalTransport $PKG
excel 1
flow 8-gym.yaml "picks a gym and adds a split made for it"
encrypted false; adb shell bmgr backupnow $PKG | tee "$OUT/backup-plain.txt"
adb uninstall $PKG; adb install "$APK"; sleep 5
flow 5-empty.yaml "without a screen lock nothing is sent to the cloud"
flow 6-set-up.yaml "a new person can set it up"
flow 7-tabs.yaml "every tap on a tab works the first time"
flow 8b-google.yaml "opens the phone's own Google account screen, then makes an account"
flow 8c-google-back.yaml "an empty phone gets the account back with Google"
flow 8d-replace.yaml "replacing an exercise also changes the workout that is running"
adb logcat -d -s AndroidRuntime:E ReactNativeJS:V ExpoModulesCore:V DocumentsUI:W BackupManagerService:V FullBackup:V BackupXmlParserLogging:V > "$OUT/logcat.txt"
adb logcat -d -b crash > "$OUT/crashes.txt"; ! grep -q "$PKG" "$OUT/crashes.txt"; ok $? "no crashes"
find ~/.maestro/tests -name '[01][0-9]*-*.png' -exec cp {} "$OUT" \; 2>/dev/null; ls ~/.maestro/tests/* | head -40
exit $FAIL
