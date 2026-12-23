#!/bin/bash
# Assemble the 0.9 release from the verified upstream runtime and PRISM files.
set -euo pipefail
export TZ=UTC LC_ALL=C
cd "$(dirname "$0")/.."
runtime=$(realpath "$1")
dest=$(realpath -m "$2")
mkdir -p "$dest"
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
echo "995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3  $runtime" | sha256sum -c -
echo "5a7c420c104629888b69da15e0b6e3862584cbb1ca1275ce23b6ba8092225833  packaging/foreground.exe" | sha256sum -c -
echo "ab5443c00ca7a282ac36c2b14b276d0c06e0686462090685745c16c84c961fcf  Prism.exe" | sha256sum -c -
node build.mjs
echo "4f3759bcf767424fe8154ca5132723e22452e4333e19e005b2f085ef549ffadf  Prism.html" | sha256sum -c -
root="$work/PRISM"
mkdir -p "$root/resources/app"
unzip -q "$runtime" -x resources/default_app.asar -d "$root"
mv "$root/electron.exe" "$root/Prism.exe"
cp native/{main.cjs,preload.cjs,package.json} packaging/foreground.exe Prism.html prism.ico "$root/resources/app/"
cp README.md "$root/"
cp Prism.exe "$dest/Prism-0.9-Lite-x64.exe"
cd "$work"
find PRISM -type f -exec chmod 644 {} + -exec touch -t 202501010000 {} +
find PRISM -type f | sort | zip -q -X -@ Prism-0.9-Standalone-x64.zip
unzip -tq Prism-0.9-Standalone-x64.zip
mv Prism-0.9-Standalone-x64.zip "$dest/"
cd "$dest"
sha256sum Prism-0.9-Lite-x64.exe Prism-0.9-Standalone-x64.zip | tee Prism-0.9.sha256
