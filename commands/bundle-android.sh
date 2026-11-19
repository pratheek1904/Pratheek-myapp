#!/usr/bin/env bash
# Builds a release Android JS bundle (plus assets) for OTA delivery.
# Output: dist/android/index.android.bundle and dist/android/<assets>
set -euo pipefail

cd "$(dirname "$0")/.."

OUT_DIR="dist/android"

rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

npx react-native bundle \
  --platform android \
  --dev false \
  --minify true \
  --entry-file index.js \
  --bundle-output "$OUT_DIR/index.android.bundle" \
  --assets-dest "$OUT_DIR"

echo "OTA bundle ready: $OUT_DIR/index.android.bundle ($(du -h "$OUT_DIR/index.android.bundle" | cut -f1))"

# Publish to local OTA server
OTA_DIR="${OTA_DIR:-/Users/admin/Desktop/ota-server/updates}"
mkdir -p "$OTA_DIR"
# Remove previous bundle/assets but keep the directory
find "$OTA_DIR" -mindepth 1 ! -name version.json -exec rm -rf {} +
cp -R "$OUT_DIR"/. "$OTA_DIR"/
VERSION="$(date +%Y%m%d%H%M%S)"
printf '{"version": "%s"}\n' "$VERSION" > "$OTA_DIR/version.json"

echo "Copied to $OTA_DIR (version $VERSION)"
