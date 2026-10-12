# HELIX ECONOMY V2.0 — INDEPENDENT GLOBAL MARKET

Independent ECONOMY module for DNA MARKET HELIX.

Pipeline:

public sources -> connectors -> normalization -> Economy Core
-> regime engine -> world state -> GLOBAL / TEMPERATURE / ECONOMY DATA
-> orbital renderer -> V8 bridge

The module is deliberately independent. It does not overwrite the HELIX core.

## Run

PowerShell:

    powershell -ExecutionPolicy Bypass -File .\runtime\collect-global-real.ps1

The collector writes:

    data\economy-world-state.json

The browser/HELIX side can import `bridge/economy-bridge.js` and
`visual/orbital-renderer.js`.

## Public connectors

- World Bank
- ECB reference exchange rates
- Frankfurter FX
- GDELT news/events
- market/news adapter interfaces for later expansion

Each normalized observation contains source, timestamp, region/category,
metric, value and metadata when available.
