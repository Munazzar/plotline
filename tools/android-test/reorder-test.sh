#!/usr/bin/env bash
# Home's Today: hold a row and drag it to reorder (1.83.0). Run on a running app that has 3+ open rows today
# (run.sh's "Explore with examples" gives that). Real touch: adb motionevent DOWN, a hold, MOVEs, UP.
AT_DIR="$(cd "$(dirname "$0")" && pwd)"; . "$AT_DIR/lib.sh"
F=0; ok() { log "ok: $1"; }; bad() { log "BUG: $1"; F=1; }
R='#view .hto .ud-l>.hto-r[data-key]'
# centre (x, y at fraction f of the height) of open row n, in screen pixels
rc() { js "(()=>{const r=document.querySelectorAll('$R .ud-x')[$1].getBoundingClientRect(),d=devicePixelRatio;return Math.round((r.x+r.width/2)*d)+' '+Math.round((r.y+r.height*$2)*d)})()" | tr -d '"'; }
order() { js "[...document.querySelectorAll('$R')].map(r=>r.dataset.key).join(',')" | tr -d '"'; }
js "location.hash='#/today'" >/dev/null; sleep 2
js "document.querySelector('#view .hto').scrollIntoView({block:'start'});scrollBy(0,-20)" >/dev/null; sleep 1
O0=$(order); N=$(echo "$O0" | tr ',' '\n' | grep -c .)
[ "$N" -ge 3 ] || { log "need 3+ open rows today, have $N"; exit 1; }
LAST=$(echo "$O0" | cut -d, -f3)
read X1 Y1 <<<"$(rc 2 0.5)"; read X0 Y0 <<<"$(rc 0 0.1)"

# a quick swipe on a row scrolls the page and doesn't reorder
adb shell input swipe "$X1" "$Y1" "$X1" "$((Y1-300))" 120; sleep 3  # let the fling stop: scrolling cancels a hold
[ "$(order)" = "$O0" ] && ok "a quick swipe doesn't reorder" || bad "a quick swipe reordered the list"
js "document.querySelector('#view .hto').scrollIntoView({block:'start'});scrollBy(0,-20)" >/dev/null; sleep 1
read X1 Y1 <<<"$(rc 2 0.5)"; read X0 Y0 <<<"$(rc 0 0.1)"

# hold the third row, drag it above the first
adb shell input motionevent DOWN "$X1" "$Y1"; sleep 0.7
LIFT=$(js "!!document.querySelector('.hto-r.hto-drag')")
for i in 1 2 3 4 5 6 7 8; do adb shell input motionevent MOVE "$X1" "$((Y1-(Y1-Y0+40)*i/8))"; done
sleep 0.3; adb shell input motionevent UP "$X1" "$((Y0-40))"; sleep 1
[ "$LIFT" = true ] && ok "holding lifts the row" || bad "holding didn't lift the row"
O1=$(order); [ "$(echo "$O1" | cut -d, -f1)" = "$LAST" ] && ok "dragged the third row to the top" || bad "order after drag: $O1 (wanted $LAST first)"
[ "$(js "!!document.querySelector('#sheet.on')")" = false ] && ok "letting go doesn't open the row" || { bad "letting go opened a sheet"; js "closeSheet()" >/dev/null; }
js "location.reload()" >/dev/null; sleep 2; for i in $(seq 30); do [ "$(js "document.readyState")" = '"complete"' ] && break; sleep 1; done; sleep 1
[ "$(order)" = "$O1" ] && ok "the order stays after a reload" || bad "order after reload: $(order) (wanted $O1)"
exit $F
