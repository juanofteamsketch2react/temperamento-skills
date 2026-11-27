#!/bin/sh
# Render og-image.html to og.png (English) and og-sv.png (Swedish) with headless Chrome.
#   sh render-og.sh
# Then bump the ?v= tag on the og:image URL in each page, or link previews keep the old picture.
set -e
cd "$(dirname "$0")"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
SRC="file://$PWD/og-image.html"
shot() { "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1200,630 \
  --virtual-time-budget=5000 --screenshot="$PWD/$1" "$2" 2>/dev/null; }
shot og.png "$SRC"
shot og-sv.png "$SRC?sv"
echo "rendered og.png and og-sv.png (1200x630). Look at both."
