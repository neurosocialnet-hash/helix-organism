DNA MARKET HELIX 7BEE CRYPTO V1.8 — RCT → VFB ORDER FIX

Canonical decision architecture:
MARKET → MARKET STATE → STRATEGIES → 7 BEES → RCT → VFB/FLYWIRE → CONSENSUS → RISK GATE → EXECUTION → RESULT → LEARNING/MEMORY

Changes:
- Audited V1.7: VFB was multiplying strategy score before the action threshold; there was no explicit RCT layer.
- Added explicit per-bee RCT behavioural state machine derived from V8.38 states:
  OBSERVE, EXPLORE, APPROACH, WAIT, COMMIT, EXPERIENCE, RECONSIDER, WITHDRAW, RECOVER.
- VFB now receives rct_score, never raw strategy_score.
- UI exposes strategy_score → RCT state/rct_score → VFB score for every bee.
- B07 defence remains independent of VFB amplification.
- MASTER V8 code remains read-only.
- LIVE remains unchanged/off by default.
- Crypto authentication code is intentionally unchanged in this architecture-only release.
