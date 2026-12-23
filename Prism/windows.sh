#!/bin/sh
set -eu
cd "$(dirname "$0")"
node build.mjs
"${ZIG:-zig}" cc -target x86_64-windows-gnu -Os -s -Wl,--subsystem,windows launcher.c prism.rc -lshell32 -lshlwapi -o Prism.exe
