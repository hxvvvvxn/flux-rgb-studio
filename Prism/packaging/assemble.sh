#!/bin/bash
# Assemble the 2.4 release from the verified upstream runtime and PRISM files.
set -euo pipefail
export TZ=UTC LC_ALL=C
cd "$(dirname "$0")/.."
runtime=$(realpath "$1")
dest=$(realpath -m "$2")
mkdir -p "$dest"
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
echo "995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3  $runtime" | sha256sum -c -
echo "a3481e59c113c937233527b6b46cb370831d2df95bd7014063a92e807c1adcd7  packaging/foreground.exe" | sha256sum -c -
echo "3e4f42ddd72a50588c0e7b79db1b46914e3b1d65760b94bee0dc7002839206f7  Prism.exe" | sha256sum -c -
node build.mjs
echo "9cdd26728d112dafa242992754cbea5aac3e0fc097fa3302ae4ff290ae29cb3e  Prism.html" | sha256sum -c -
root="$work/PRISM"
mkdir -p "$root/resources/app"
unzip -q "$runtime" -x resources/default_app.asar -d "$root"
mv "$root/electron.exe" "$root/Prism.exe"
cp native/{main.cjs,preload.cjs,package.json} packaging/foreground.exe Prism.html prism.ico "$root/resources/app/"
cp README.md presets/Space-WASD.json "$root/"
cp presets/Space-WASD.json "$dest/"
cp Prism.exe "$dest/Prism-2.4-Lite-x64.exe"
cd "$work"
find PRISM -type f -exec chmod 644 {} + -exec touch -t 202501010000 {} +
find PRISM -type f | sort | zip -q -X -@ Prism-2.4-Standalone-x64.zip
unzip -tq Prism-2.4-Standalone-x64.zip
mv Prism-2.4-Standalone-x64.zip "$dest/"
cd "$dest"
sha256sum Space-WASD.json Prism-2.4-Lite-x64.exe Prism-2.4-Standalone-x64.zip | tee Prism-2.4.sha256
