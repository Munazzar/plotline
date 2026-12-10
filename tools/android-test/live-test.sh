#!/bin/bash
# Instant reactions on Android 15 (1.85.0, LiveCycle.java): runs only for someone in a share, a start Android refuses
# in the background comes back by exact alarm a minute later, Android's dataSync limit (shortened here to a minute with
# device_config) stops it without a crash, and after a reboot it comes back by itself. Needs an API 35 emulator and a
# WebView-debug build already installed and onboarded (run.sh). The sharing space is fake, so it never connects: this
# checks the service's life, not reactions arriving.
#   tools/android-test/live-test.sh        Failures: out/live-bugs.txt
set -u
. "$(dirname "$0")/lib.sh"
export ANDROID_SERIAL="${ANDROID_SERIAL:-emulator-5554}"
BUGS="$OUT/live-bugs.txt"; : > "$BUGS"
bug() { log "BUG: $*"; echo "$*" >> "$BUGS"; }
ok() { log "ok: $*"; }
J() { timeout 40 bash -c "$(declare -f js q); AT_DIR='$AT_DIR'; js \"\$1\"" _ "$1"; }
running() { adb shell dumpsys activity services $PKG/.LiveShare | grep -ac 'ServiceRecord{'; }
crashed() { adb logcat -d -b crash | grep -ac "$PKG"; }
cfg() { J "(()=>{NATIVE.shareCfg(JSON.stringify({on:true,key:'k',pid:'test-project',rtdb:'https://test.invalid',rt:'tok',email:'tester@example.com',seen:$1,priv:'',owned:[]}));return 1})()" >/dev/null; }
open() { adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 4; forward_devtools >/dev/null 2>&1; }

adb shell appops set $PKG SCHEDULE_EXACT_ALARM allow
adb logcat -c -b crash
open
J '(()=>{NATIVE.liveShare(true);return 1})()' >/dev/null

# 1. not in any share: nothing runs
cfg '[]'; sleep 3
[ "$(running)" = 0 ] && ok "not in a share: no background service" || bug "runs for someone in no share"

# 2. in a share: it runs, and the next stretch is booked
cfg '["s1"]'; sleep 3
[ "$(running)" -ge 1 ] && ok "in a share: running" || bug "in a share but not running"
adb shell dumpsys alarm | grep -a -A3 "$PKG" | grep -aq "SHARE_CHECK" && ok "next stretch booked" || bug "no SHARE_CHECK alarm booked"

# 3. refused in the background, back by alarm: stop it, leave the app, poke the receiver from adb
adb shell am stopservice -n $PKG/.LiveShare >/dev/null; adb shell input keyevent HOME; sleep 15
adb shell am broadcast -a com.munazzar.plotline.SHARE_CHECK -n $PKG/.ShareCheck >/dev/null; sleep 5
log "running after the background poke: $(running) (Android may refuse it here)"
log "waiting 75 s for the retry alarm"; sleep 75
[ "$(running)" -ge 1 ] && ok "came back by alarm in the background" || bug "didn't come back by alarm"

# 4. Android's limit (1 minute here): it stops, no crash
adb shell device_config set_sync_disabled_for_tests until_reboot; adb shell device_config put activity_manager data_sync_fgs_timeout_duration 60000
adb shell am stopservice -n $PKG/.LiveShare >/dev/null; open; cfg '["s1"]'; sleep 3
[ "$(running)" -ge 1 ] || bug "didn't start for the limit check"
adb shell input keyevent HOME  # Android only counts the time while the app is in the background
log "waiting 90 s for the limit"; sleep 90
[ "$(running)" = 0 ] && ok "stopped at Android's limit" || bug "still running past the limit"
[ "$(crashed)" = 0 ] && ok "no crash at the limit" || bug "crash at the limit: $(adb logcat -d -b crash | grep -a -m3 'Exception')"
adb shell device_config delete activity_manager data_sync_fgs_timeout_duration

# 5. reboot: back by itself within a couple of minutes
adb reboot; adb wait-for-device; until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; do sleep 2; done
log "rebooted; waiting 120 s"; sleep 120
[ "$(running)" -ge 1 ] && ok "back after a reboot" || bug "not back after a reboot"
[ "$(crashed)" = 0 ] && ok "no crash after the reboot" || bug "crash after reboot: $(adb logcat -d -b crash | grep -a -m3 'Exception')"

open; J '(()=>{NATIVE.liveShare(false);NATIVE.shareCfg(JSON.stringify({on:false}));return 1})()' >/dev/null
log "done: $(wc -l < "$BUGS") bug(s)"
