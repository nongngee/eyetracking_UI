#!/usr/bin/env bash
# Render static frames (PNG), the all-screens PDF, and the Figma capture JSON with headless Edge.
# Usage:  bash tools/render.sh        (run from the UI folder)
set -e
cd "$(dirname "$0")/.."
UI="$(pwd -W 2>/dev/null || pwd)"
EDGE="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
URL="file:///$UI/index.html"
TMPP="$UI/tools/.edge-profile"
FLAGS=(--headless --disable-gpu --hide-scrollbars --user-data-dir="$TMPP" --force-device-scale-factor=1 --run-all-compositor-stages-before-draw)

mkdir -p screens
for s in s0 s1 s2 s3 s4 s5 s6 s9 s7 s8; do
  S=$(echo $s | tr a-z A-Z)
  "$EDGE" "${FLAGS[@]}" --window-size=1440,900 --virtual-time-budget=4000 --screenshot="$UI/screens/$S.png" "$URL?export=1&screen=$s" >/dev/null 2>&1
  echo "screens/$S.png"
done
"$EDGE" "${FLAGS[@]}" --window-size=1440,900 --virtual-time-budget=4000 --screenshot="$UI/screens/S9b.png" "$URL?export=1&screen=s9&eq=3&scroll=1" >/dev/null 2>&1
echo "screens/S9b.png  (S9 with image + text blocks)"
"$EDGE" "${FLAGS[@]}" --window-size=1440,900 --virtual-time-budget=6000 --no-pdf-header-footer --print-to-pdf="$UI/UI_AppleLight_Screens.pdf" "$URL?all=1" >/dev/null 2>&1
echo "UI_AppleLight_Screens.pdf"
"$EDGE" "${FLAGS[@]}" --window-size=1440,900 --virtual-time-budget=8000 --dump-dom "$URL?capture=1" > "$UI/tools/capture_dom.html" 2>/dev/null
echo "tools/capture_dom.html"
