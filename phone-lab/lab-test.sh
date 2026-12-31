#!/usr/bin/env bash
# Taps the card on a LOCKED Android phone and reports what happened. Run by .github/workflows/device-lab.yml.
# Pictures are also printed into the log as text (PIC lines), so a session that cannot open artifacts can still see them.
set -u
APP=com.logchamp.phonelab
HERE=$(cd "$(dirname "$0")" && pwd)
MIC="0 0"
OUT=${1:-out}; mkdir -p "$OUT"
say() { echo "LAB $*" | tee -a "$OUT/report.txt"; }
picture() {
  adb exec-out screencap -p > "$OUT/$1.png"
  python3 - "$OUT/$1.png" "$1" <<'P' || say "no small picture of $1"
import base64, io, sys
from PIL import Image
i = Image.open(sys.argv[1]).convert("RGB"); i.thumbnail((440, 1000)); b = io.BytesIO(); i.save(b, "JPEG", quality=62)
t = base64.b64encode(b.getvalue()).decode()
for n in range(0, len(t), 3000): print("PIC", sys.argv[2], t[n:n + 3000])
P
}
# Finds a button by its description on the screen and taps the middle of it.
press() {
  adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1; adb exec-out cat /sdcard/ui.xml > "$OUT/ui.xml"
  local at
  at=$(python3 - "$OUT/ui.xml" "$1" <<'P'
import re, sys, xml.etree.ElementTree as E
try:
    for n in E.parse(sys.argv[1]).iter("node"):
        if sys.argv[2] in (n.get("content-desc"), n.get("text")):
            a, b, c, d = map(int, re.findall(r"\d+", n.get("bounds"))); print((a + c) // 2, (b + d) // 2); break
except E.ParseError: pass
P
)
  if [ -z "$at" ]; then say "button '$1' is NOT on the screen"; return 1; fi
  [ "$1" = "Say your set" ] && MIC=$at
  adb shell input tap $at; sleep 3
}
lock() { adb shell input keyevent KEYCODE_SLEEP; sleep 3; adb shell input keyevent KEYCODE_WAKEUP; sleep 3; }
locked() { adb shell dumpsys window | grep -oE 'isKeyguardShowing=(true|false)' | head -1; }
# Taps the mic and plays a voice into it.
hear() {
  local name; name=$(basename "$2" .wav)
  say "$1: playing $name"
  adb shell input tap $MIC; sleep 1.2
  pactl list short source-outputs | sed 's/^/LAB phone is reading: /'
  paplay "$2"; sleep 4; picture "$1-$name"
}
round() { # $1 name, $2 holdMic
  adb logcat -c; adb shell am force-stop $APP
  adb shell am start -W -n $APP/.MainActivity --ez lab true --ez holdMic "$2" > /dev/null; sleep 9
  picture "$1-app"
  adb shell locksettings set-pin 1234 > /dev/null
  sleep "$3" # time to fetch the speech pack
  lock; say "$1: $(locked)"; picture "$1-locked"
  press "More"; press "Log set"; picture "$1-logged"
  press "Say your set"; sleep 1; picture "$1-listening"; sleep 5
  for clip in "$HERE"/clips/*.wav; do hear "$1" "$clip"; done
  say "$1: after the taps $(locked)"
  adb logcat -d -s PhoneLab:V AndroidRuntime:E ActivityManager:W | grep -E "PhoneLab|$APP" | sed 's/^/LOG /' | tail -60 | tee -a "$OUT/report.txt"
  adb shell locksettings clear --old 1234 > /dev/null; adb shell wm dismiss-keyguard; sleep 2
}
adb install -r -g "$2"
adb emu avd hostmicon | sed 's/^/LAB mic: /'
adb shell cmd package list packages | grep -iE 'speech|googlequicksearchbox|\.tts|android\.as' | sed 's/^/LAB has /'
round held true 40
round at-tap false 0
cp "$OUT/ui.xml" "$OUT/last-ui.xml" 2> /dev/null
grep -oE '(text|content-desc)="[^"]+"' "$OUT/ui.xml" | sort -u | head -40 | sed 's/^/LAB on screen: /'
exit 0
