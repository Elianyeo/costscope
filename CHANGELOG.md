# Changelog

## 0.1.0 (unreleased)

First public-ready candidate for the multi-platform MVP.

### Included

- Local-only Node.js CLI: auto-detects Claude Code, Codex, Kimi Code, WorkBuddy, Antigravity and Qwen transcripts; keeps `--json`, `--share`, `--svg`, `--since`, `--prices`, `sources` and `update-prices`.
- Electron desktop app for macOS with React + TypeScript + Vite, restricted preload IPC, `nodeIntegration: false` and `contextIsolation: true`.
- Shared pure parsers in `src/core/parsers.js` and Node-layer scan in `src/node/scan.js`; CLI and desktop use the same discovery, parsing, pricing and aggregation.
- Worker-thread scanning in the desktop app; large transcript sets do not block the main process.
- Privacy-safe JSON/SVG report export with an aggregate-only whitelist: no paths, project names, session IDs or raw log lines.
- 12 locale/currency pairs: zh-CN/CNY, zh-TW/TWD, en-US/USD, ja-JP/JPY, ko-KR/KRW, fr/de/it/es/pt/EUR, vi-VN/VND and id-ID/IDR.
- Fixed offline FX reference rates; analysis remains canonical in USD.
- Regression fixtures and contract tests for CLI fields, exit codes, statistics, default/manual directories, JSON `null` lines, partial price overrides and 150k-record scans.
- macOS signing scaffolding: hardened runtime, minimal `build/entitlements.mac.plist` (JIT only) and `scripts/verify-mac-signing.sh` checking `codesign`, `spctl` and `stapler`. `dist:mac` / `verify:mac` scripts added; credentials are supplied only through environment variables.

### Fixed

- Desktop: the currency label above the total now follows the selected locale instead of the currency captured at scan time. Switching language without rescanning used to show `TOTAL SPEND · CNY` above a `$5,675.00` amount; label and figure now always agree.

### Verified in this build

- 33 automated tests, TypeScript type check and Vite builds pass.
- Desktop GUI smoke: the Electron window loads the renderer, the locale selector exposes 12 options and the source selector 5; the packaged build reports version 0.1.0.
- Packaged macOS app: `preload → IPC → worker` scan round trip returns the same request count and USD cost as the CLI, with `locale/currency/fxRate` carried through `meta`.
- Worker threads load correctly from inside `app.asar`; no unpacked resources are required.
- Report export contains no project names, local paths or session IDs.
- Locale switch without rescanning keeps label and amount consistent (`TOTAL SPEND · USD` above `$5,675.00`), checked against the packaged app over CDP.

### Not yet verified for public release

- Native dialogs on a real install, and real log paths on a machine outside this environment.
- macOS signing and notarization themselves: no Developer ID certificate or Apple credentials exist in this environment, so the build is unsigned (`verify:mac` reports `not ready for public distribution`). No custom app icon is bundled.
- Real Codex `.jsonl.zst` archives on a desktop install.
- Live FX rates: rates are fixed reference values, not market data.

All cost figures are estimates from local logs and built-in or user-supplied pricing. They are not a substitute for the provider's invoice.
