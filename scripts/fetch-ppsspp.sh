#!/usr/bin/env bash
# Downloads the unmodified PPSSPP v2.0.2 sources and all submodules. Safe to run again.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d vendor/ppsspp/.git ] || git clone --depth 1 --branch v2.0.2 https://github.com/hrydgard/ppsspp.git vendor/ppsspp
[ "$(git -C vendor/ppsspp describe --tags --exact-match)" = "v2.0.2" ] || { echo "vendor/ppsspp is not v2.0.2: delete it and rerun" >&2; exit 1; }
# Always run this, so an interrupted download gets completed.
git -C vendor/ppsspp submodule update --init --recursive --depth 1
