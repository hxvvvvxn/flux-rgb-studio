#!/bin/bash
# Assemble the 1.3 release from the verified upstream runtime and PRISM files.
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
echo "c3b8173d00dd34fe9bf6f731fdc4d8cb701766d8a3825b53d5a6df908fedb267  Prism.exe" | sha256sum -c -
node build.mjs
echo "3ae5d8387b3678a3da0aa55ec7123a23fb8a3059d3b4055c74853ccd94d04eac  Prism.html" | sha256sum -c -
root="$work/PRISM"
mkdir -p "$root/resources/app"
unzip -q "$runtime" -x resources/default_app.asar -d "$root"
mv "$root/electron.exe" "$root/Prism.exe"
cp native/{main.cjs,preload.cjs,package.json} packaging/foreground.exe Prism.html prism.ico "$root/resources/app/"
cp README.md "$root/"
cp Prism.exe "$dest/Prism-1.3-Lite-x64.exe"
cd "$work"
find PRISM -type f -exec chmod 644 {} + -exec touch -t 202501010000 {} +
find PRISM -type f | sort | zip -q -X -@ Prism-1.3-Standalone-x64.zip
unzip -tq Prism-1.3-Standalone-x64.zip
mv Prism-1.3-Standalone-x64.zip "$dest/"
cd "$dest"
sha256sum Prism-1.3-Lite-x64.exe Prism-1.3-Standalone-x64.zip | tee Prism-1.3.sha256
