"""Reuse full integrity checks for an unchanged DB/WAL; never write the database."""
import hashlib
import json
import os
from pathlib import Path
import tempfile
import time
import sqlite3
import subprocess
import sys


def fingerprint(path):
    path = Path(path).resolve()
    items = []
    for item in (path, Path(str(path) + '-wal')):
        try:
            stat = item.stat()
            items.append([str(item), stat.st_size, stat.st_mtime_ns, stat.st_ctime_ns])
        except FileNotFoundError:
            items.append([str(item), None])
    return items


def cache_path(path, cache_dir):
    key = hashlib.sha256(str(Path(path).resolve()).encode()).hexdigest()
    return Path(cache_dir) / (key + '.json')


def cached_integrity(path, cache_dir):
    before = fingerprint(path)
    try:
        cached = json.loads(cache_path(path, cache_dir).read_text(encoding='utf-8'))
        if (cached['version'] == 1 and cached['fingerprint'] == before
                and isinstance(cached['integrity'], str)
                and 0 <= time.time() - cached['checkedAt'] <= 3600):
            return cached['integrity'], {'cached': True, 'checkedAt': cached['checkedAt'],
                                         'method': 'FULL_INTEGRITY_CHECK_UNCHANGED_DB_AND_WAL'}
    except (OSError, ValueError, KeyError, TypeError):
        pass
    return None


def verified_integrity(connection, path, cache_dir, force=False):
    before = fingerprint(path)
    cache_dir = Path(cache_dir)
    cache_file = cache_path(path, cache_dir)
    if not force:
        cached = cached_integrity(path, cache_dir)
        if cached is not None:
            return cached
    values = [row[0] for row in connection.execute('PRAGMA integrity_check').fetchall()]
    integrity = 'ok' if values == ['ok'] else '; '.join(str(value) for value in values)
    checked_at = time.time()
    after = fingerprint(path)
    if before == after:
        cached = {'version': 1, 'fingerprint': after, 'integrity': integrity, 'checkedAt': checked_at}
        try:
            cache_dir.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=cache_dir, delete=False) as tmp:
                json.dump(cached, tmp)
                temp_path = Path(tmp.name)
            os.replace(temp_path, cache_file)
        except OSError:
            if 'temp_path' in locals():
                temp_path.unlink(missing_ok=True)
    return integrity, {'cached': False, 'checkedAt': checked_at, 'method': 'FULL_INTEGRITY_CHECK'}


def launch_audit(path, cache_dir):
    """Queue a read-only auditor; the worker's OS lock prevents concurrent full scans."""
    cache_dir = Path(cache_dir)
    cache_dir.mkdir(parents=True, exist_ok=True)
    with (cache_dir / 'audit.log').open('ab') as log:
        return subprocess.Popen([sys.executable, str(Path(__file__).resolve()), '--audit', str(Path(path).resolve()), str(cache_dir.resolve())],
                         stdin=subprocess.DEVNULL, stdout=log, stderr=log,
                         creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))


def audit_worker(path, cache_dir):
    cache_dir = Path(cache_dir)
    lock_path = cache_path(path, cache_dir).with_suffix('.lock')
    with lock_path.open('a+b') as lock:
        lock.seek(0, 2)
        if lock.tell() == 0:
            lock.write(b'0')
            lock.flush()
        lock.seek(0)
        if os.name == 'nt':
            import msvcrt
            try:
                msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
            except OSError:
                return
        else:
            import fcntl
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                return
        if cached_integrity(path, cache_dir) is not None:
            return
        db = sqlite3.connect(Path(path).resolve().as_uri() + '?mode=ro', uri=True)
        try:
            db.execute('PRAGMA query_only=ON')
            result = verified_integrity(db, path, cache_dir)
            print(json.dumps({'path': str(path), 'integrity': result[0], 'verification': result[1]}), flush=True)
        finally:
            db.close()


if __name__ == '__main__':
    if len(sys.argv) != 4 or sys.argv[1] != '--audit':
        raise SystemExit('Use --audit DATABASE CACHE_DIRECTORY')
    audit_worker(sys.argv[2], sys.argv[3])
