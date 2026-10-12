"""Bounded recycling of redundant snapshots; financial/learning tables are excluded."""
import hashlib
import json
import shutil
from pathlib import Path

MAX_BYTES = 3_800_000_000
RESERVE_BYTES = 64 * 1024 * 1024
ALLOWED = {'observations': ('health', 'stress', 'opportunity_confidence'),
           'decisions': ('price', 'confidence')}


def physical_bytes(path):
    return sum(p.stat().st_size for p in (Path(str(path)+suffix) for suffix in ('', '-wal', '-shm')) if p.is_file())


def configure(db, limit=MAX_BYTES):
    if limit <= 1024*1024:raise RuntimeError('MEMORY_CAPACITY_PAUSED: insufficient database budget')
    page = db.execute('PRAGMA page_size').fetchone()[0]
    reserve = min(RESERVE_BYTES, limit // 4)
    db.execute(f'PRAGMA max_page_count={max(1, (limit-reserve)//page)}')
    db.execute('PRAGMA wal_autocheckpoint=256')
    db.execute(f'PRAGMA journal_size_limit={reserve}')
    db.executescript('''
      CREATE TABLE IF NOT EXISTS memory_recycle_batches (
        batch_key TEXT PRIMARY KEY, source_table TEXT NOT NULL,
        first_id INTEGER NOT NULL, last_id INTEGER NOT NULL,
        row_count INTEGER NOT NULL, digest TEXT NOT NULL,
        summary_json TEXT NOT NULL, pruned INTEGER NOT NULL DEFAULT 0
      );
    ''')
    db.commit()


def guard(db, incoming_bytes=0, limit=MAX_BYTES, additional_paths=()):
    path = Path(db.execute('PRAGMA database_list').fetchone()[2])
    # Reuse free SQLite pages; do not VACUUM a multi-GB store on every cycle.
    if not db.in_transaction:
        checkpoint = db.execute('PRAGMA wal_checkpoint(TRUNCATE)').fetchone()
        if checkpoint[0]:
            raise RuntimeError('MEMORY_CHECKPOINT_BUSY: retry after active readers finish')
    used = physical_bytes(path) + sum(physical_bytes(p) for p in additional_paths)
    required = max(1024*1024, int(incoming_bytes)*4)
    if used + required > limit or shutil.disk_usage(path.parent).free < required + min(RESERVE_BYTES, limit//4):
        raise RuntimeError('MEMORY_CAPACITY_PAUSED: preserved learning and ledger; insufficient room within 7.25 GB budget')
    return {'limitBytes': limit, 'physicalBytes': used, 'policy': 'WRITE_VERIFY_COMMIT_PRUNE'}


def _rows(db, table, first, last):
    return db.execute(f'SELECT * FROM {table} WHERE id BETWEEN ? AND ? ORDER BY id', (first, last)).fetchall()


def _digest(rows):
    return hashlib.sha256(json.dumps(rows, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode()).hexdigest()


def recycle(db, table, keep, batch=48, after_commit=None):
    if table not in ALLOWED:
        raise ValueError('Only redundant observations/decisions may be recycled')
    if keep < 1 or batch < 1:
        raise ValueError('Recycling must preserve the latest snapshot')
    if db.in_transaction:
        raise RuntimeError('Commit the learning cycle before recycling')
    # A committed journal survives interruption between consolidation and pruning.
    pending = db.execute('SELECT batch_key,first_id,last_id,row_count,digest,summary_json FROM memory_recycle_batches WHERE source_table=? AND pruned=0 ORDER BY first_id LIMIT 1', (table,)).fetchone()
    if pending is None:
        db.execute('BEGIN IMMEDIATE')
        try:
            count = db.execute(f'SELECT COUNT(*) FROM {table}').fetchone()[0]
            amount = min(batch, max(0, count-keep))
            if not amount:
                db.commit()
                return 0
            cursor = db.execute(f'SELECT * FROM {table} ORDER BY id LIMIT ?', (amount,))
            names = [c[0] for c in cursor.description]
            rows=[];size=0
            for row in cursor:
                encoded_size=len(json.dumps(row,ensure_ascii=False).encode())
                if rows and size+encoded_size>4*1024*1024:break
                rows.append(row);size+=encoded_size
            first, last = rows[0][names.index('id')], rows[-1][names.index('id')]
            digest = _digest(rows)
            summary = {'count': len(rows), 'sums': {}}
            for field in ALLOWED[table]:
                if field in names:
                    summary['sums'][field] = sum(float(row[names.index(field)] or 0) for row in rows)
            # Preserve categorical evidence rather than retaining every JSON snapshot.
            fields = ('operating_mode', 'regime') if table == 'observations' else ('instrument', 'mode', 'action')
            summary['groups'] = {}
            for row in rows:
                key = json.dumps([row[names.index(f)] for f in fields if f in names])
                summary['groups'][key] = summary['groups'].get(key, 0)+1
            encoded = json.dumps(summary, sort_keys=True, allow_nan=False)
            key = f'{table}:{first}:{last}:{digest}'
            pending = (key, first, last, len(rows), digest, encoded)
            db.execute('INSERT INTO memory_recycle_batches(batch_key,source_table,first_id,last_id,row_count,digest,summary_json) VALUES(?,?,?,?,?,?,?)', (key, table, first, last, len(rows), digest, encoded))
            stored = db.execute('SELECT batch_key,first_id,last_id,row_count,digest,summary_json FROM memory_recycle_batches WHERE batch_key=?', (key,)).fetchone()
            if stored != pending:
                raise RuntimeError('MEMORY_CONSOLIDATION_VERIFY_FAILED')
            db.commit()
        except BaseException:
            db.rollback()
            raise
        if after_commit:
            after_commit()
    key, first, last, count, digest, encoded = pending
    db.execute('BEGIN IMMEDIATE')
    try:
        # Another worker may have finished this committed batch while we waited.
        if db.execute('SELECT pruned FROM memory_recycle_batches WHERE batch_key=?', (key,)).fetchone()[0]:
            db.commit()
            return 0
        rows = _rows(db, table, first, last)
        if len(rows) != count or _digest(rows) != digest or json.loads(encoded)['count'] != count:
            raise RuntimeError('MEMORY_PRUNE_VERIFY_FAILED: source changed; nothing removed')
        db.execute(f'DELETE FROM {table} WHERE id BETWEEN ? AND ?', (first, last))
        db.execute('UPDATE memory_recycle_batches SET pruned=1 WHERE batch_key=?', (key,))
        db.commit()
        return count
    except BaseException:
        db.rollback()
        raise
