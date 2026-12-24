#!/bin/sh
set -eu
cd "$(dirname "$0")"
version=45.8.2
file=electron-v$version-win32-x64.zip
cache="${PRISM_CACHE:-$PWD/.build}"
mkdir -p "$cache"
if [ ! -f "$cache/$file" ]; then
 curl -fLSs --retry 2 "https://github.com/electron/electron/releases/download/v$version/$file" -o "$cache/$file"
fi
echo "995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3  $cache/$file" | sha256sum -c -
node build.mjs
dir=$(mktemp -d "$cache/prism-XXXXXXXX")
dest="$dir/PRISM"
mkdir -p "$dest/resources/app"
unzip -q "$cache/$file" -x resources/default_app.asar -d "$dest"
mv "$dest/electron.exe" "$dest/Prism.exe"
cp native/package.json native/*.cjs Prism.html prism.ico "$dest/resources/app/"
cp README.md "$dest"
"${ZIG:-zig}" cc -target x86_64-windows-gnu -Os -s native/foreground.c -luser32 -o "$dest/resources/app/foreground.exe"
(cd "$dir" && zip -q -r Prism-2.5-Standalone-x64.zip PRISM)
mv "$dir/Prism-2.5-Standalone-x64.zip" "$cache/"
echo "$cache/Prism-2.5-Standalone-x64.zip"
