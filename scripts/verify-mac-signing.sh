#!/usr/bin/env bash
# Verify macOS signing, Gatekeeper acceptance and notarization stapling.
# Usage: scripts/verify-mac-signing.sh [path/to/Costscope.app]
set -u

APP="${1:-release/mac-arm64/Costscope.app}"
fail=0

if [ ! -d "$APP" ]; then
  echo "app not found: $APP"
  echo "run: npm run dist:mac   (or: npx electron-builder --dir --mac)"
  exit 2
fi

echo "== app =="
echo "$APP"

echo
echo "== signature =="
if codesign --verify --deep --strict --verbose=2 "$APP" 2>&1; then
  codesign -dv --verbose=4 "$APP" 2>&1 | grep -E "Authority|TeamIdentifier|Identifier|Timestamp|Runtime Version" || true
else
  echo "NOT SIGNED or signature invalid"
  fail=1
fi

echo
echo "== hardened runtime =="
if codesign -d --entitlements :- "$APP" 2>/dev/null | grep -q "allow-jit"; then
  echo "entitlements: allow-jit present"
else
  echo "entitlements: allow-jit missing (signed builds should include it)"
  fail=1
fi

echo
echo "== gatekeeper (spctl) =="
if spctl -a -vv -t exec "$APP" 2>&1; then
  echo "gatekeeper: accepted"
else
  echo "gatekeeper: rejected (expected until the app is signed with a Developer ID)"
  fail=1
fi

echo
echo "== notarization ticket =="
if xcrun stapler validate "$APP" 2>&1; then
  echo "staple: valid"
else
  echo "staple: no ticket (run 'xcrun stapler staple' after notarization)"
  fail=1
fi

echo
if [ "$fail" -eq 0 ]; then
  echo "RESULT: ready for distribution"
else
  echo "RESULT: not ready for public distribution"
fi
exit "$fail"
