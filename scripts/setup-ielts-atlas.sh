#!/bin/sh
# Installs IELTS Atlas (https://github.com/sallowayma-git/IELTS-practice) into ielts-atlas/ for
# local, personal use and adds the English interface (js/atlas-en.js) to its pages.
# ielts-atlas/ is git-ignored: the app's author asks that it is not hosted on public websites.
#
#   sh scripts/setup-ielts-atlas.sh            download + patch
#   sh scripts/setup-ielts-atlas.sh --patch    only (re)patch an existing ielts-atlas/
set -e
cd "$(dirname "$0")/.."

VERSION=0.6.4.1
APP=ielts-atlas

if [ "$1" != "--patch" ]; then
  if [ -e "$APP" ]; then
    echo "$APP/ already exists. Move it away first, or run with --patch." >&2
    exit 1
  fi
  TMP=$(mktemp -d)
  curl -fsSL -o "$TMP/atlas.zip" "https://github.com/sallowayma-git/IELTS-practice/releases/download/v$VERSION/ielts-practice-$VERSION.zip"
  curl -fsSL -o "$TMP/LICENSE" "https://raw.githubusercontent.com/sallowayma-git/IELTS-practice/v$VERSION/LICENSE"
  unzip -q "$TMP/atlas.zip" -d "$APP"
  cp "$TMP/LICENSE" "$APP/LICENSE"
fi

patch_page() {
  page="$APP/$1"
  src="$2"
  [ -f "$page" ] || return 0
  if grep -q 'atlas-en.js' "$page"; then
    echo "already patched: $page"
  else
    perl -0pi -e "s#(<head[^>]*>)#\$1\n<script src=\"$src\" charset=\"utf-8\"></script>#" "$page"
    echo "patched: $page"
  fi
}

patch_page index.html ../js/atlas-en.js
patch_page assets/generated/reading-exams/reading-practice-unified.html ../../../../js/atlas-en.js
patch_page assets/generated/listening-exams/listening-practice-unified.html ../../../../js/atlas-en.js
