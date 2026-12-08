#!/usr/bin/env bash
# Print the facts needed for a distribution note: version, minimum macOS, arch, size, SHA-256.
# Usage: scripts/print-hashes.sh [path/to/Costscope.app] [path/to/zip]
set -u

APP="${1:-release/mac-arm64/Costscope.app}"
ZIP="${2:-$(ls -t release/*.zip 2>/dev/null | head -1)}"

if [ -f "$APP/Contents/Info.plist" ]; then
  echo "version      $(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$APP/Contents/Info.plist" 2>/dev/null)"
  echo "min_macos    $(/usr/libexec/PlistBuddy -c 'Print :LSMinimumSystemVersion' "$APP/Contents/Info.plist" 2>/dev/null)"
  echo "arch         $(file "$APP/Contents/MacOS/Costscope" | sed 's/.*: //')"
fi

if [ -n "$ZIP" ] && [ -f "$ZIP" ]; then
  echo "zip          $(basename "$ZIP")"
  echo "bytes        $(stat -f%z "$ZIP")"
  echo "sha256       $(shasum -a 256 "$ZIP" | awk '{print $1}')"
else
  echo "zip          (not found)"
fi
