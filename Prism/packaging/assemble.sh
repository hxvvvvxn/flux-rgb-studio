#!/bin/bash
# Assemble the 2.1 release from the verified upstream runtime and PRISM files.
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
echo "c0729911774143cdfa0b593eab176ab15ffe56432e7b9b0894a7735b0cc0a48d  Prism.exe" | sha256sum -c -
node build.mjs
echo "8b9fcd48f03d0a79e3d59d11114d96fc2836b0974a1d8fbaac88137294ec6011  Prism.html" | sha256sum -c -
root="$work/PRISM"
mkdir -p "$root/resources/app"
unzip -q "$runtime" -x resources/default_app.asar -d "$root"
mv "$root/electron.exe" "$root/Prism.exe"
cp native/{main.cjs,preload.cjs,package.json} packaging/foreground.exe Prism.html prism.ico "$root/resources/app/"
cp README.md presets/Space-WASD.json "$root/"
cp presets/Space-WASD.json "$dest/"
cp Prism.exe "$dest/Prism-2.1-Lite-x64.exe"
cd "$work"
find PRISM -type f -exec chmod 644 {} + -exec touch -t 202501010000 {} +
find PRISM -type f | sort | zip -q -X -@ Prism-2.1-Standalone-x64.zip
unzip -tq Prism-2.1-Standalone-x64.zip
mv Prism-2.1-Standalone-x64.zip "$dest/"
cd "$dest"
sha256sum Space-WASD.json Prism-2.1-Lite-x64.exe Prism-2.1-Standalone-x64.zip | tee Prism-2.1.sha256
