#!/bin/bash
# Blocks timer lock (1.84.0) on the emulator: while locked, a block turned off or made weaker somewhere else still blocks
# (the page sends the phone the copy taken when the lock started), the page's own switch won't turn it off, Shorts
# blocking keeps YouTube blocked when the Android switch is off, and everything lets go once the lock runs out.
#   tools/android-test/lock-test.sh [apk]     (fresh install unless SKIP_INSTALL=1; needs a WebView-debug build)
# Failures: out/lock-bugs.txt.
set -u
. "$(dirname "$0")/lib.sh"
export ANDROID_SERIAL="${ANDROID_SERIAL:-emulator-5554}"
BUGS="$OUT/lock-bugs.txt"; : > "$BUGS"
bug() { log "BUG: $*"; echo "$*" >> "$BUGS"; }
ok() { log "ok: $*"; }
J() { timeout 40 bash -c "$(declare -f js q); AT_DIR='$AT_DIR'; js \"\$1\"" _ "$1"; }
shield() { adb shell dumpsys window windows | grep -a 'ty=APPLICATION_OVERLAY' | grep -ac 'adjust=resize'; }
open_app() { adb shell monkey -p "$1" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep "${2:-5}"; }
home() { adb shell input keyevent HOME; sleep 2; }
back() { open_app "$PKG" 4; forward_devtools >/dev/null 2>&1; }
CLOCK=com.google.android.deskclock; IG=com.instagram.android
F="$AT_DIR/fake-apps/out"; [ -f "$F/$IG.apk" ] || bash "$AT_DIR/fake-apps/build.sh" >/dev/null
adb install -r "$(cygpath -w "$F/$IG.apk")" | grep -q Success || bug "could not install the Instagram stand-in"
ig() { adb shell am start -n $IG/fake.Feed >/dev/null; sleep 5; }

APK="${1:?apk}"
if [ "${SKIP_INSTALL:-0}" != 1 ]; then log "installing $APK"; install_app "$APK"; sleep 3; fi
forward_devtools
adb shell appops set $PKG GET_USAGE_STATS allow; adb shell appops set $PKG SYSTEM_ALERT_WINDOW allow
adb shell settings put secure enabled_accessibility_services null >/dev/null 2>&1
J '(()=>{S.settings.name="Sam";S.settings.ins={...(S.settings.ins||{}),engine:"copy"};localStorage.removeItem("plotline.focus");closeSheet();
 const c=BLOCKS.cfg(),d=new Date(),p=n=>String(n).padStart(2,"0"),a=new Date(d-120000),z=new Date(+d+3600000);
 c.tl=null;c.sect.ig=false;c.allow=[];c.rules=[{id:"ts",kind:"sched",on:true,name:"Clock time",apps:["com.google.android.deskclock"],all:false,allow:[],from:p(a.getHours())+":"+p(a.getMinutes()),to:p(z.getHours())+":"+p(z.getMinutes()),days:[],fr:"hard",more:5}];
 save();BLOCKS.push(true);go("blocks");return 1})()' >/dev/null; sleep 3

# 1. the block works before the lock
open_app $CLOCK; [ "$(shield)" = 1 ] && ok "schedule blocks Clock" || bug "no block screen over Clock before the lock"; home

# 2. lock for a day with real taps: the card, then Lock for 1 day
back; J 'go("blocks"),1' >/dev/null; sleep 2
tapel '[data-act=blkLock]'; sleep 1.5; tapel '#sheet [data-act=blkLockGo]'; sleep 2
J '!!(BLOCKS.cfg().tl&&BLOCKS.cfg().tl.until>Date.now()+86000000)' | grep -q true && ok "locked for a day with taps" || bug "lock didn't start"

# 3. the page's switch won't turn it off
tapel '.blk-tg' && sleep 1.5
J 'BLOCKS.cfg().rules[0].on' | grep -q true && ok "switch refused while locked" || bug "switch turned the block off while locked"

# 4. turned off elsewhere (as synced data from another device): the phone keeps blocking
J '(()=>{const c=BLOCKS.cfg();c.rules[0].on=false;c.sect.ig=true;save();BLOCKS.push(true);return 1})()' >/dev/null; sleep 2; home
open_app $CLOCK; [ "$(shield)" = 1 ] && ok "a block switched off elsewhere still blocks while locked" || bug "lock let a switched-off block go"; home
# 5. Reels on + Android switch off: all of Instagram stays blocked while locked
ig; [ "$(shield)" = 1 ] && ok "Instagram blocked while locked with the Android switch off" || bug "Instagram open while locked with the switch off"; home

# 6. the lock runs out: the switched-off block and the Instagram block let go
back; J '(()=>{const c=BLOCKS.cfg();c.tl.until=Date.now()-1000;save();BLOCKS.push(true);return 1})()' >/dev/null; sleep 2; home
open_app $CLOCK; [ "$(shield)" = 0 ] && ok "Clock opens once the lock is over" || bug "Clock still blocked after the lock ended"; home
ig; [ "$(shield)" = 0 ] && adb shell dumpsys window | grep -a -m1 mCurrentFocus | grep -q fake.Feed && ok "Instagram opens once the lock is over" || bug "Instagram still blocked after the lock ended"; home

back; J '(()=>{const c=BLOCKS.cfg();c.tl=null;c.rules=[];c.sect.ig=false;save();BLOCKS.push(true);return 1})()' >/dev/null
log "done: $(wc -l < "$BUGS") bug(s)"
