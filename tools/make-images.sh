#!/bin/sh
# Renders media/: the share card, the PNG icon and the README images, with
# headless Chrome against the local server. Start it first, from the repo:
#   python3 -m http.server 9123
# then (the heights are each section's height at 1200 px; measure again if a
# section grows):
#   sh tools/make-images.sh
set -e
cd "$(dirname "$0")/.."
CHROME=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}
BASE=${BASE:-http://localhost:9123}
shot() { # name width height url
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=${4:-1} \
    --virtual-time-budget=3000 --window-size="$2,$3" --screenshot="media/$1" "$5" >/dev/null 2>&1
  echo "media/$1"
}
shot card.png      1200 630  1 "$BASE/tools/card.html"
shot icon-180.png  180  180  1 "$BASE/tools/icon.html"
shot themes.png    1200 862  2 "$BASE/?shot=themes"
shot boxes.png     1200 907  2 "$BASE/?shot=boxes"
shot tables.png    1200 694  2 "$BASE/?shot=tables"
shot controls.png  1200 893  2 "$BASE/?shot=controls"
shot windows.png   1200 841  2 "$BASE/?shot=windows"
