import pathlib
import os,tempfile
import json
import hashlib
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path
from circular_memory import configure, guard, recycle, MAX_BYTES
from block_memory import persist_blocks
from experience_extractor import extract, persist, prepare, require_extracted, backfill, persist_counterfactuals

MAX_ROWS = 288
MIN_SNAPSHOT_SECONDS = 300
PRUNE_BATCH = 48
UNIVERSAL_MAX_ENTRIES = 4096
UNIVERSAL_MAX_BYTES = 64 * 1024 * 1024
UNIVERSAL_ITEM_MAX_BYTES = 16 * 1024
SNAPSHOT_SCHEMA = 8


def connect(db_path, read_only=False):
    path = Path(db_path)
    if not path.is_file() and not (os.environ.get('HELIX_ALLOW_TEST_MEMORY_CREATE')=='1' and path.resolve().is_relative_to(pathlib.Path(tempfile.gettempdir()).resolve())):raise RuntimeError("MEMORY_OFFLINE: no empty Organism fallback")
    if read_only:
        db = sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True, timeout=15)
        db.execute("PRAGMA query_only=ON")
        return db
    db = sqlite3.connect(path, timeout=15)
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("PRAGMA synchronous=NORMAL")
    db.executescript("""
      CREATE TABLE IF NOT EXISTS observations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        recorded_at TEXT NOT NULL,
        tick INTEGER NOT NULL,
        operating_mode TEXT NOT NULL,
        regime TEXT,
        energy REAL, reserves REAL, health REAL, stress REAL,
        opportunity_confidence REAL, market_json TEXT,
        environment_json TEXT, brain_json TEXT, feed_json TEXT, lab_json TEXT, bee_json TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_observations_time ON observations(recorded_at);
      CREATE TABLE IF NOT EXISTS learning_experiences (
        cycle INTEGER PRIMARY KEY, recorded_at TEXT NOT NULL, order_id TEXT, ticker TEXT, action TEXT,
        predicted REAL, observed REAL, reward REAL, prediction_error REAL, dopamine_delta REAL,
        synapses_updated INTEGER, weight_delta REAL, timing TEXT, strategy_id TEXT, bee_ids_json TEXT, memory_saved INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS consolidation (
        day TEXT PRIMARY KEY,
        samples INTEGER NOT NULL,
        avg_health REAL, avg_stress REAL, avg_confidence REAL,
        learning_cycles INTEGER, trading_cycles INTEGER,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS memory_receipts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        recorded_at TEXT NOT NULL, observation_id INTEGER, snapshot_hash TEXT,
        bee_count INTEGER NOT NULL DEFAULT 0, strategy_profile_count INTEGER NOT NULL DEFAULT 0,
        learning_trace_count INTEGER NOT NULL DEFAULT 0, experiences_inserted INTEGER NOT NULL DEFAULT 0,
        schema_version INTEGER NOT NULL, write_ok INTEGER NOT NULL, error TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_memory_receipts_time ON memory_receipts(recorded_at);
      CREATE TABLE IF NOT EXISTS strategic_learning (
        experience_key TEXT PRIMARY KEY, recorded_at TEXT NOT NULL, cycle INTEGER,
        order_id TEXT, ticker TEXT, action TEXT, strategy_id TEXT,
        learning_reward REAL, monetary_pnl REAL, prediction_error REAL,
        timing TEXT, bee_ids_json TEXT, source_snapshot_hash TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS universal_memory (
        memory_key TEXT PRIMARY KEY, category TEXT NOT NULL, quality REAL NOT NULL,
        uses INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        payload_json TEXT NOT NULL, source_snapshot_hash TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_universal_quality ON universal_memory(quality,updated_at);
    """)
    columns = {row[1] for row in db.execute("PRAGMA table_info(observations)")}
    if "lab_json" not in columns:
        db.execute("ALTER TABLE observations ADD COLUMN lab_json TEXT")
    if "bee_json" not in columns:
        db.execute("ALTER TABLE observations ADD COLUMN bee_json TEXT")
    for name, declaration in (
        ("snapshot_schema", "INTEGER NOT NULL DEFAULT 1"),
        ("bee_count", "INTEGER NOT NULL DEFAULT 0"),
        ("strategy_profile_count", "INTEGER NOT NULL DEFAULT 0"),
        ("learning_trace_count", "INTEGER NOT NULL DEFAULT 0"),
        ("snapshot_hash", "TEXT")
    ):
        if name not in columns:
            db.execute(f"ALTER TABLE observations ADD COLUMN {name} {declaration}")
    db.commit()
    configure(db)
    prepare(db)
    db.commit()
    return db


def clean(value):
    """Serialize atomically. Never truncate JSON: a truncated snapshot cannot recover."""
    return json.dumps(value if value is not None else {}, separators=(",", ":"), ensure_ascii=False)


def load_json(value, fallback=None):
    try:
        return json.loads(value or "{}")
    except (json.JSONDecodeError, TypeError):
        return {} if fallback is None else fallback


def remember_universal(db, key, category, quality, payload, now, snapshot_hash):
    encoded = clean(payload)
    if len(encoded.encode("utf-8")) > UNIVERSAL_ITEM_MAX_BYTES:
        return False
    db.execute("""INSERT INTO universal_memory
      (memory_key,category,quality,uses,created_at,updated_at,payload_json,source_snapshot_hash)
      VALUES (?,?,?,1,?,?,?,?) ON CONFLICT(memory_key) DO UPDATE SET
      quality=max(universal_memory.quality,excluded.quality),uses=universal_memory.uses+1,
      updated_at=excluded.updated_at,payload_json=excluded.payload_json,
      source_snapshot_hash=excluded.source_snapshot_hash""",
      (str(key), str(category), max(0.0, min(1.0, float(quality))), now, now, encoded, snapshot_hash))
    return True


def prune_universal(db):
    count, size = db.execute("SELECT COUNT(*),COALESCE(SUM(length(payload_json)),0) FROM universal_memory").fetchone()
    while count > UNIVERSAL_MAX_ENTRIES or size > UNIVERSAL_MAX_BYTES:
        batch = min(64, max(1, count - UNIVERSAL_MAX_ENTRIES))
        db.execute("""DELETE FROM universal_memory WHERE memory_key IN
          (SELECT memory_key FROM universal_memory ORDER BY quality ASC,uses ASC,updated_at ASC LIMIT ?)""", (batch,))
        count, size = db.execute("SELECT COUNT(*),COALESCE(SUM(length(payload_json)),0) FROM universal_memory").fetchone()


def record(db, payload):
    guard(db, len(clean(payload).encode('utf-8')))
    require_extracted(db)
    recycle(db, 'observations', MAX_ROWS, PRUNE_BATCH)
    state = payload.get("state") or {}
    opportunities = payload.get("opportunities") or []
    confidence = max([float(x.get("confidence") or 0) for x in opportunities] or [0])
    now = datetime.now(timezone.utc).isoformat()
    bee = payload.get("bee") or {}
    bees = bee.get("bees") if isinstance(bee.get("bees"), list) else []
    traces = extract(bee, payload.get("lab") or {})
    strategy_profiles = sum(1 for item in bees if isinstance(item, dict) and isinstance(item.get("strategyProfile"), dict))
    bee_json = clean(bee)
    snapshot_hash = hashlib.sha256(bee_json.encode("utf-8")).hexdigest()
    reason = str((payload.get("persistence") or {}).get("reason") or "PERIODIC")
    latest = db.execute("""SELECT id,recorded_at,snapshot_hash,bee_count,strategy_profile_count,
      learning_trace_count FROM observations ORDER BY id DESC LIMIT 1""").fetchone()
    if latest and reason == "PERIODIC":
        try:
            age = (datetime.now(timezone.utc) - datetime.fromisoformat(latest[1])).total_seconds()
        except (TypeError, ValueError):
            age = MIN_SNAPSHOT_SECONDS
        if age < MIN_SNAPSHOT_SECONDS:
            with db:
                persist_blocks(db,(payload.get("lab") or {}).get("collectiveDecision") or {},remember_universal,now,snapshot_hash)
                prune_universal(db)
                added=persist(db,traces,now,snapshot_hash)
                persist_counterfactuals(db,payload.get("lab") or {},now)
            return {"stored": True, "verified": True, "throttled": True,
                    "recordedAt": latest[1], "observationId": latest[0],
                    "snapshotHash": latest[2], "rows": db.execute("SELECT COUNT(*) FROM observations").fetchone()[0],
                    "beeCount": len(bees), "strategyProfileCount": latest[4],
                    "learningTraceCount": latest[5], "experiencesInserted": added,
                    "schemaVersion": SNAPSHOT_SCHEMA}
    db.execute("BEGIN IMMEDIATE")
    cursor = db.execute("""INSERT INTO observations
      (recorded_at,tick,operating_mode,regime,energy,reserves,health,stress,
       opportunity_confidence,market_json,environment_json,brain_json,feed_json,lab_json,bee_json,
       snapshot_schema,bee_count,strategy_profile_count,learning_trace_count,snapshot_hash)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""", (
        now, int(payload.get("tick") or 0), str(state.get("operatingMode") or "LEARNING")[:16],
        str(state.get("regime") or "")[:32], float(state.get("energy") or 0),
        float(state.get("reserves") or 0), float(state.get("health") or 0),
        float(state.get("stress") or 0), confidence, clean(payload.get("market")),
        clean(payload.get("environment")), clean(payload.get("brain")), clean(payload.get("feeds")), clean(payload.get("lab")), bee_json,
        SNAPSHOT_SCHEMA, len(bees), strategy_profiles, len(traces), snapshot_hash
    ))
    observation_id = cursor.lastrowid
    persist_blocks(db,(payload.get("lab") or {}).get("collectiveDecision") or {},remember_universal,now,snapshot_hash)
    inserted = persist(db,traces,now,snapshot_hash)
    persist_counterfactuals(db,payload.get("lab") or {},now)
    db.execute('INSERT INTO learning_extraction_audit VALUES(?,?,?,?,1)',(observation_id,snapshot_hash,len(traces),inserted))
    for strategy in (bee.get("strategyRepository") or []):
        if not isinstance(strategy, dict) or not strategy.get("id"): continue
        remember_universal(db, f"STRATEGY:{strategy['id']}:{strategy.get('version','1')}",
          "STRATEGY", .72 if strategy.get("validation") not in (None, "UNTESTED") else .5,
          strategy, now, snapshot_hash)
    remember_universal(db, "HOMEOSTASIS:CORE:1", "HOMEOSTASIS", 1.0, {
      "authority": ["MARKET_RHYTHM", "CONFIDENCE", "RISK", "HIVE_STATE"],
      "paperOnly": True, "individualMemoryLimit": 160, "collectiveMemoryLimit": 500,
      "inheritance": "COMPACT_VALIDATED_VARIATION", "plasticityRequired": True,
      "principle": "HIVE_PERSISTS_INDIVIDUAL_RENEWS",
      "flywire": {"version": "v783", "role": "SHARED_IMMUTABLE_CONNECTOME_ARCHITECTURE",
        "layers": ["SENSORY", "INTEGRATION", "MEMORY", "DECISION", "HOMEOSTASIS", "ACTION", "FEEDBACK"],
        "adaptiveSurface": ["WEIGHTS", "PRIORS", "RISK_SENSITIVITY", "SPECIALIZATION", "PLASTICITY"]}}, now, snapshot_hash)
    prune_universal(db)
    db.execute("""INSERT INTO memory_receipts
      (recorded_at,observation_id,snapshot_hash,bee_count,strategy_profile_count,learning_trace_count,experiences_inserted,schema_version,write_ok)
      VALUES (?,?,?,?,?,?,?,?,1)""", (now,observation_id,snapshot_hash,len(bees),strategy_profiles,len(traces),inserted,SNAPSHOT_SCHEMA))
    db.commit()
    written = db.execute('SELECT snapshot_hash FROM observations WHERE id=?', (observation_id,)).fetchone()
    if written != (snapshot_hash,):
        raise RuntimeError('MEMORY_SNAPSHOT_VERIFY_FAILED')
    recycled = recycle(db, 'observations', MAX_ROWS, PRUNE_BATCH)
    count = db.execute('SELECT COUNT(*) FROM observations').fetchone()[0]
    return {"stored": True, "verified": True, "recordedAt": now, "observationId": observation_id,
            "snapshotHash": snapshot_hash, "rows": count, "recycled": recycled, "beeCount": len(bees),
            "strategyProfileCount": strategy_profiles, "learningTraceCount": len(traces),
            "experiencesInserted": inserted, "schemaVersion": SNAPSHOT_SCHEMA}


def consolidate(db):
    require_extracted(db)
    guard(db)
    recycled = recycle(db, 'observations', MAX_ROWS, PRUNE_BATCH)
    rows = db.execute("""SELECT substr(recorded_at,1,10), COUNT(*), AVG(health), AVG(stress),
      AVG(opportunity_confidence), SUM(operating_mode='LEARNING'), SUM(operating_mode IN ('TRADING','PAPER TRADING','LIVE TRADING'))
      FROM observations GROUP BY substr(recorded_at,1,10)""").fetchall()
    now = datetime.now(timezone.utc).isoformat()
    db.executemany("""INSERT INTO consolidation VALUES (?,?,?,?,?,?,?,?)
      ON CONFLICT(day) DO UPDATE SET samples=excluded.samples,avg_health=excluded.avg_health,
      avg_stress=excluded.avg_stress,avg_confidence=excluded.avg_confidence,
      learning_cycles=excluded.learning_cycles,trading_cycles=excluded.trading_cycles,
      updated_at=excluded.updated_at""", [(*row, now) for row in rows])
    db.commit()
    return {"consolidatedDays": len(rows), "updatedAt": now, "recycled": recycled}


def status(db, check_integrity=True):
    row = db.execute("SELECT COUNT(*), MIN(recorded_at), MAX(recorded_at), AVG(health), AVG(stress), AVG(opportunity_confidence) FROM observations").fetchone()
    days = db.execute("SELECT COUNT(*) FROM consolidation").fetchone()[0]
    cycles = db.execute("SELECT SUM(operating_mode='LEARNING'), SUM(operating_mode IN ('TRADING','PAPER TRADING','LIVE TRADING')) FROM observations").fetchone()
    experiences = db.execute("SELECT COUNT(*) FROM strategic_learning").fetchone()[0]
    universal_count, universal_bytes = db.execute("SELECT COUNT(*),COALESCE(SUM(length(payload_json)),0) FROM universal_memory").fetchone()
    latest = db.execute("""SELECT recorded_at,bee_count,strategy_profile_count,learning_trace_count,
      snapshot_schema,snapshot_hash FROM observations ORDER BY id DESC LIMIT 1""").fetchone()
    receipt = db.execute("""SELECT recorded_at,write_ok,error FROM memory_receipts ORDER BY id DESC LIMIT 1""").fetchone()
    integrity = db.execute("PRAGMA quick_check").fetchone()[0] if check_integrity else "NOT_CHECKED"
    latest = latest or (None,0,0,0,0,None)
    return {"available": True, "superintendence": True, "integrity": integrity, "samples": row[0], "firstAt": row[1], "lastAt": row[2],
            "averageHealth": row[3] or 0, "averageStress": row[4] or 0,
            "averageConfidence": row[5] or 0, "consolidatedDays": days,
            "learningCycles": experiences, "learningModeSnapshots": cycles[0] or 0, "tradingModeSnapshots": cycles[1] or 0, "tradingCycles": cycles[1] or 0,
            "maxSamples": MAX_ROWS, "maxStorageBytes": MAX_BYTES, "recyclingPolicy": "WRITE_VERIFY_COMMIT_PRUNE", "storage": "SQLite WAL · TRANSACTIONAL", "strategicExperiences": experiences,
            "universalMemoryEntries": universal_count, "universalMemoryBytes": universal_bytes,
            "universalMemoryMaxEntries": UNIVERSAL_MAX_ENTRIES, "universalMemoryMaxBytes": UNIVERSAL_MAX_BYTES,
            "latestSnapshotAt": latest[0], "latestBeeCount": latest[1], "strategyProfileCount": latest[2],
            "learningTraceCount": latest[3], "snapshotSchema": latest[4], "snapshotHash": latest[5],
            "lastWriteAt": receipt[0] if receipt else None, "lastWriteOk": bool(receipt[1]) if receipt else False,
            "lastWriteError": receipt[2] if receipt else None}


def recent(db):
    # Select the restorable snapshot before loading its potentially large payload.
    selected = db.execute("SELECT id FROM observations WHERE bee_json IS NOT NULL AND bee_json NOT IN ('', '{}', 'null') ORDER BY id DESC LIMIT 1").fetchone()
    if selected is None:
        selected = db.execute("SELECT id FROM observations ORDER BY id DESC LIMIT 1").fetchone()
    if selected is None:
        return {"available": True, "restored": False}
    row = db.execute("""SELECT tick,operating_mode,regime,energy,reserves,health,stress,
      environment_json,brain_json,feed_json,lab_json,bee_json,recorded_at,id FROM observations WHERE id=?""", selected).fetchone()
    universal = [{"key": key, "category": category, "quality": quality, "uses": uses,
                  "payload": load_json(payload)} for key,category,quality,uses,payload in db.execute(
      "SELECT memory_key,category,quality,uses,payload_json FROM universal_memory ORDER BY quality DESC,uses DESC LIMIT 256")]
    return {"available": True, "restored": True, "tick": row[0], "state": {
        "operatingMode": row[1], "regime": row[2], "energy": row[3],
        "reserves": row[4], "health": row[5], "stress": row[6]
      }, "environment": load_json(row[7]), "brain": load_json(row[8]),
      "feeds": load_json(row[9]), "lab": load_json(row[10]), "bee": load_json(row[11]),
      "universalMemory": universal, "recordedAt": row[12], "observationId": row[13]}


def reports(db):
    rows = db.execute("""SELECT recorded_at,tick,operating_mode,regime,lab_json
      FROM observations ORDER BY id DESC LIMIT 80""").fetchall()
    result = []
    for recorded_at, tick, mode, regime, lab_json in rows:
        try:
            lab = json.loads(lab_json or "{}")
        except json.JSONDecodeError:
            lab = {}
        chosen = lab.get("chosen") or {}
        result.append({"recordedAt": recorded_at, "tick": tick, "mode": mode,
          "regime": regime, "action": f"{chosen.get('asset','-')} {chosen.get('action','HOLD')}",
          "reward": lab.get("reward") or 0, "equity": lab.get("equity") or 100})
    return {"available": True, "reports": result}


def main():
    if len(sys.argv) < 3:
        raise SystemExit("usage: memory_store.py DATABASE command")
    command = sys.argv[2]
    db = connect(sys.argv[1], read_only=command in ("status", "status-fast", "integrity", "recent", "reports"))
    if command == "record":
        result = record(db, json.load(sys.stdin))
    elif command == "audit-blocks":
        payload=json.load(sys.stdin)
        with db:
            added=persist_blocks(db,payload.get("collective") or {},remember_universal,datetime.now(timezone.utc).isoformat(),source=str(payload.get("source") or "HELIX"))
            prune_universal(db)
        result={"stored":True,"diagnosticsStored":added,"financialTrade":False,"pipeline":"D OPERATIVE -> E UNIVERSAL -> C AEROSPACE"}
    elif command == "consolidate":
        result = consolidate(db)
    elif command == "backfill":
        result = backfill(db)
    elif command in ("status", "status-fast"):
        result = status(db, check_integrity=command == "status")
    elif command == "integrity":
        result = {"integrity": db.execute("PRAGMA quick_check").fetchone()[0], "integrityCheckedAt": datetime.now(timezone.utc).isoformat()}
    elif command == "recent":
        result = recent(db)
    elif command == "reports":
        result = reports(db)
    else:
        raise SystemExit("unknown command")
    print(json.dumps(result, separators=(",", ":")))


if __name__ == "__main__":
    main()
