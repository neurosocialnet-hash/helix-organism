# HELIX GAME-DEVS V1.0 FINAL

Standalone financial-domain transcription of the Game Dev Tycoon development/progression loop.

## Included
- GDT-style Topic / Genre / Platform / Audience translated to Sector / Strategy / Market / Horizon.
- Three development phases and nine original GDT development dimensions, translated one-to-one to asset analysis.
- Genre weighting matrix, Technology/Design ratios, repetition penalty.
- Research tree and unlocks.
- Custom analysis engines.
- Staff/Bee hiring and office/hive progression.
- Contracts and information/marketing.
- Reviews, reputation/fans, XP, capital and persistent project history.
- Export/import memory JSON.
- HELIX bridge event/API.
- Standalone browser execution; no build system required.

## Run
Extract ZIP and open `index.html` in a modern Chromium browser.

## Boundary
No proprietary Game Dev Tycoon source code, artwork, audio or other assets are bundled. The project uses an original implementation of publicly documented mechanics and a financial-domain semantic transcription.

## Market provider
V1 intentionally keeps the market-result provider synthetic so the game can be tested independently. `bridge/helix-bridge.js` is the integration boundary for Economy Simulator / V8. Do not use synthetic rewards as trading signals.


## V1.1 Economy/V8 bridge
GAME-DEVS now supports three result providers: `synthetic`, `economy`, and `v8`.
External modes do **not** silently fall back to synthetic results. If the external provider does not answer, the project is not committed, preventing contamination of GAME-DEVS/V8 learning memory.

Protocol: `HELIX-ECONOMY-BRIDGE-V1`.
Request: `EVALUATE_ASSET_PROJECT`.
Response: `ASSET_PROJECT_RESULT` with the same `requestId`.
Required external result field: `rewardPct`.

`bridge/economy-adapter.example.js` is the insertion point for OpenTTD/OpenTTDLab or another consolidated economy core.
