#!/usr/bin/env bash
# Shorts and Reels blocking (1.80.0, ReelGuard.java) on the emulator: run after run.sh (app installed and onboarded).
# The real YouTube/Instagram/Facebook need a signed-in, up-to-date install, so this uses stand-in apps with the same
# package names and the same screen markers (fake-apps/, built by fake-apps/build.sh): a feed with a Short inside it,
# and the full-screen player. It checks: the page asks for the Android switch; with blocking off the player stays;
# with it on the player is left every time (to the feed), the feed itself is never touched, and the page counts.
# Real apps change their markers with updates: check those on a phone (adb shell uiautomator dump on the Shorts screen).
# Usage: ANDROID_SERIAL=emulator-5554 tools/android-test/reels-test.sh
. "$(dirname "$0")/lib.sh"
F="$AT_DIR/fake-apps/out"; [ -f "$F/com.facebook.katana.apk" ] || bash "$AT_DIR/fake-apps/build.sh" >/dev/null
BUGS="$OUT/reels-bugs.txt"; : > "$BUGS"
ok() { log "ok: $1"; }
bug() { log "BUG: $1"; echo "$1" >> "$BUGS"; }
front() { adb shell dumpsys window | grep -a -m1 mCurrentFocus | grep -ao '[a-z.]*/fake\.[A-Za-z]*\|nexuslauncher\|com.munazzar.plotline' | head -1; }
sect() { js "(()=>{const c=BLOCKS.cfg();c.sect.$1=$2;c.u=Date.now();save();BLOCKS.push(true);return 1})()" >/dev/null; sleep 0.5; }
count() { js "+((JSON.parse(PlotlineAssist.blockState()).sectn||{}).$1||0)"; }

log "=== Shorts and Reels"
# a stand-in can only go where the real app isn't installed (the emulator's YouTube is part of the system image, so
# YouTube is checked with the real app on a phone); real apps are never removed
ROWS=""
for row in "yt com.google.android.youtube" "ig com.instagram.android" "fb com.facebook.katana"; do
  set -- $row
  if adb shell pm list packages | tr -d "" | grep -qx "package:$2" && ! adb shell dumpsys package $2 | grep -q "fake.Feed"; then log "note: the real $2 is installed, no stand-in for $1"; continue; fi
  adb install -r "$(cygpath -w "$F/$2.apk")" | grep -q Success && ROWS="$ROWS|$1 $2" || bug "could not install the stand-in $2"
done
adb shell settings put secure enabled_accessibility_services '""'; sleep 1
launch >/dev/null 2>&1
js 'location.hash="#/blocks";1' >/dev/null; sleep 1.5
[ "$(js 'JSON.parse(PlotlineAssist.blockState()).access')" = false ] && ok "page knows the Android switch is off" || bug "access should be false before the switch"
sect yt true; js 'render(false);1' >/dev/null; sleep 1
[ "$(js '!!document.querySelector("#blkSect [data-act=blkSetup]")')" = true ] && ok "Blocks offers Finish setting up" || bug "no Finish setting up while the switch is off"
js 'localStorage.removeItem("plotline.sectOk");localStorage.removeItem("plotline.sectTried");document.querySelector("#blkSect").scrollIntoView({block:"center"});1' >/dev/null; sleep 0.5; shot reels-need >/dev/null
tapel '#blkSect [data-act=blkSetup]'; sleep 1.2
[ "$(js 'document.querySelector("#sheet.on h2").innerText')" = '"How it works"' ] && ok "setup starts with what it does (Play disclosure)" || bug "setup didn't start with the disclosure"
shot reels-disclosure >/dev/null
tapel '#sheet [data-k=agree]'; sleep 1; shot reels-steps >/dev/null
[ "$(js '!!document.querySelector("#sheet .blk-rs")')" = false ] && ok "no restricted-setting step before the first try" || bug "restricted step shown too early"
tapel '#sheet [data-act=blkSetupGo][data-k=access]'; sleep 2.5
adb shell dumpsys window | grep -a -m1 mCurrentFocus | grep -qi 'settings' && ok "Turn it on opens Android's Accessibility settings" || bug "Turn it on did not open Settings: $(adb shell dumpsys window | grep -a -m1 mCurrentFocus)"
shot reels-settings >/dev/null
adb shell settings put secure enabled_accessibility_services com.munazzar.plotline/com.munazzar.plotline.ReelGuard
adb shell settings put secure accessibility_enabled 1; sleep 3
adb shell input keyevent BACK; sleep 2
[ "$(js 'document.querySelector("#sheet.on h2")&&document.querySelector("#sheet.on h2").innerText')" = '"All set"' ] && ok "back in Plotlines the setup says All set by itself" || bug "setup didn't notice the switch: $(js 'document.querySelector("#sheet.on h2")&&document.querySelector("#sheet.on h2").innerText')"
shot reels-allset >/dev/null; js 'closeSheet();1' >/dev/null
launch >/dev/null 2>&1; js 'BLOCKS.push(true);render(false);1' >/dev/null; sleep 1
[ "$(js 'JSON.parse(PlotlineAssist.blockState()).guard')" = true ] && ok "service running" || bug "ReelGuard not running after the switch"
[ "$(js '!document.querySelector("#blkSect .blk-sn")')" = true ] && ok "the switch note goes away" || bug "switch note still shown"
for k in yt ig fb; do sect $k false; done

IFS="|" read -ra RL <<< "${ROWS#|}"
for row in "${RL[@]}"; do
  set -- $row; K=$1; P=$2
  # off: the player stays
  adb shell am force-stop $P; adb shell am start -n $P/fake.Feed >/dev/null; sleep 1.5; adb shell am start -n $P/fake.Player >/dev/null; sleep 2.5
  [ "$(front)" = "$P/fake.Player" ] && ok "$K off: the player stays open" || bug "$K off: player closed ($(front))"
  adb shell am force-stop $P; launch >/dev/null 2>&1; sect $K true; C0=$(count $K)
  # the feed (with a Short inside it) is left alone
  adb shell am start -n $P/fake.Feed >/dev/null; sleep 4
  [ "$(front)" = "$P/fake.Feed" ] && ok "$K on: the feed stays open" || bug "$K on: the feed was closed ($(front))"
  # on: every time the player opens, it's left for the feed
  fails=0
  for n in 1 2 3 4 5 6 7 8 9 10; do
    adb shell am start -n $P/fake.Player >/dev/null; sleep 2.6
    f=$(front); [ "$f" = "$P/fake.Feed" ] || { fails=$((fails+1)); bug "$K try $n: in front is $f"; adb shell am start -n $P/fake.Feed >/dev/null; sleep 2; }
  done
  [ $fails = 0 ] && ok "$K on: player left for the feed 10 of 10 times"
  # opened straight into the player (no feed under it): Back leaves the app
  adb shell am force-stop $P; adb shell am start -n $P/fake.Player >/dev/null; sleep 3
  case "$(front)" in *fake.Player) bug "$K: opened straight into the player and stayed" ;; *) ok "$K: opened straight into the player, left to $(front)" ;; esac
  # 1.83.4: a player Back cannot leave: the app is reopened at its start screen, never sent Home (Home closed the app and
  # let YouTube keep playing in picture-in-picture)
  adb shell am start -n $P/fake.Feed >/dev/null; sleep 1.5; adb shell am start -n $P/fake.Player --ez stuck true >/dev/null; sleep 4
  [ "$(front)" = "$P/fake.Feed" ] && ok "$K: Back stuck in the player: reopened at the start screen" || bug "$K: Back stuck in the player: in front is $(front)"
  C1=$(count $K); [ $((C1 - C0)) -ge 11 ] && ok "$K: counted $((C1 - C0)) today" || bug "$K: count went $C0 -> $C1"
  shot reels-$K >/dev/null
  launch >/dev/null 2>&1
done

js 'location.hash="#/blocks";render(false);1' >/dev/null; sleep 1.5; js 'document.querySelector("#blkSect").scrollIntoView({block:"center"});1' >/dev/null; sleep 0.5
log "page says: $(js '[...document.querySelectorAll("#blkSect .blk-r small")].map(e=>e.innerText).join(" | ")')"
shot reels-page >/dev/null
# 1.81.0 lock: with a passcode set, turning the Android switch off blocks the whole app until it's back on
set -- ${RL[0]}; LK=$1; LP=$2
adb shell appops set com.munazzar.plotline GET_USAGE_STATS allow; adb shell appops set com.munazzar.plotline SYSTEM_ALERT_WINDOW allow
js "(()=>{const c=BLOCKS.cfg();c.sect.$LK=true;c.pin={h:'x',salt:'y',at:Date.now()};save();BLOCKS.push(true);return 1})()" >/dev/null; sleep 1
[ "$(js 'BLOCKS.cfg().sect.'$LK'')" = true ] && ok "locked with a passcode"
adb shell settings put secure enabled_accessibility_services '""'; sleep 3
adb shell am start -n $LP/fake.Feed >/dev/null
shield() { adb shell dumpsys window | grep -a -m1 mCurrentFocus | grep -q 'u0 com.munazzar.plotline}'; }
for i in 1 2 3 4 5 6 7 8 9 10; do shield && break; sleep 1; done
shield && ok "switch off while locked: the whole app is blocked" || bug "switch off while locked: no block screen over $LP"
shot reels-guard-shield >/dev/null
adb shell settings put secure enabled_accessibility_services com.munazzar.plotline/com.munazzar.plotline.ReelGuard
for i in 1 2 3 4 5 6 7 8 9 10; do shield || break; sleep 1; done
shield && bug "switch back on: block screen still there" || ok "switch back on: the app opens again"
launch >/dev/null 2>&1
[ "$(js '(JSON.parse(PlotlineAssist.blockState()).log||[]).some(x=>x.k==="off")')" = true ] && ok "the switch-off is on record" || bug "no record of the switch being turned off"
js "(()=>{const c=BLOCKS.cfg();c.pin=null;save();BLOCKS.push(true);return 1})()" >/dev/null
# all off again: the service asks for no events and the player stays (on a stand-in)
for k in yt ig fb; do sect $k false; done
set -- ${RL[0]}; adb shell am start -n $2/fake.Feed >/dev/null; sleep 1.5; adb shell am start -n $2/fake.Player >/dev/null; sleep 2.5
[ "$(front)" = "$2/fake.Player" ] && ok "all off: nothing is blocked" || bug "all off: player closed ($(front))"
adb shell dumpsys accessibility | grep -a -m1 -o 'eventTypes=[^,]*' | sed 's/^/service /'
launch >/dev/null 2>&1
[ -s "$BUGS" ] && { log "reels test: FAIL"; cat "$BUGS"; exit 1; } || log "reels test: pass"
