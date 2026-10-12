# DNA MARKET HELIX · 7BEE CRYPTO V1.6

Lightweight seven-bee engine. The V8 master SQLite database is opened read-only; all new 7BEE learning is stored in `data/sevenbee_memory.sqlite`.

## Start
Run `START-7BEE.bat`. Default mode is PAPER.

On the first cycle the engine requests **500 Crypto.com candlesticks** (default `1m`) using `public/get-candlestick`, then computes RSI, EMA, momentum, Donchian and risk from that history. `STATUS` shows `Candles: n/500`.

## Connect Crypto.com private API
1. In Crypto.com Exchange create an API key. Use only the permissions you need and IP whitelisting where available.
2. Copy `.env.example` to `.env` in this folder.
3. Put the key and secret only in `.env`:
   `CRYPTOCOM_API_KEY=...`
   `CRYPTOCOM_API_SECRET=...`
4. Restart 7BEE and press `TEST CRYPTO`. This signs `private/get-accounts`; it does not place an order.
5. PAPER remains the default. LIVE requires the API credentials and the explicit phrase `ENABLE-7BEE-LIVE`.

Never share `.env`, commit it to Git, or put credentials in the V8 master database.

## LIVE safety
LIVE is implemented but never selected automatically. Current V1.6 submits only market BUY orders and caps each order with `live_max_order_usd`. LIVE SELL remains disabled until exchange-side position reconciliation is implemented. Crypto.com order submission is asynchronous; an accepted REST request is not proof of a fill.

## Configuration
`config.json`: instrument, 500-candle bootstrap, timeframe, paper capital/order size, decision interval and LIVE caps.


## V1.6 — External Virtual Fly Brain
VFB is accessed externally through the official read-only VFBquery service. No API key is required. The adapter queries a mushroom-body circuit (Kenyon cell -> mushroom body output neuron), caches structural connectivity metadata, and uses only a bounded topology gain (0.90–1.10) to modulate strategy evidence. VFB never receives Crypto.com credentials/account data and can never place an order. If VFB is unavailable, gain=1.0 and 7BEE continues normally.

The Crypto.com candlestick bootstrap paginates backwards until 500 unique timestamps are collected (subject to upstream availability).
