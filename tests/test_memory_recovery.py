import hashlib
from contextlib import closing
import io
import json
from pathlib import Path
import sqlite3
import runpy
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import Mock, patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'plugins/aerospace-total-memory'))
sys.path.insert(0, str(ROOT / 'server/learning'))
from integrity_cache import verified_integrity, launch_audit, cached_integrity
from study_sources import SourceReadError, read_source_batches


class MemoryRecoveryTests(unittest.TestCase):
    def test_background_audit_finishes_read_only_and_reuses_result(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'memory.sqlite'
            db = sqlite3.connect(path)
            db.execute('CREATE TABLE retained(value TEXT)')
            db.commit()
            db.close()
            before = hashlib.sha256(path.read_bytes()).hexdigest()
            cache = Path(temp) / 'cache'
            worker = launch_audit(path, cache)
            self.assertEqual(worker.wait(timeout=20), 0)
            self.assertEqual(cached_integrity(path, cache)[0], 'ok')
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), before)
            worker = launch_audit(path, cache)
            self.assertEqual(worker.wait(timeout=20), 0)

    def test_pending_audit_never_claims_verified_integrity(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'memory.sqlite'
            db = sqlite3.connect(path)
            for table in ['source_records', 'fused_knowledge', 'ai_sessions', 'recycle_batches', 'meta']:
                db.execute('CREATE TABLE ' + table + '(id TEXT)')
            db.close()
            output = io.StringIO()
            with patch('integrity_cache.launch_audit') as launch, patch('sys.argv', ['storage.py', str(path)]), patch('sys.stdin', io.StringIO('{"command":"state"}')), patch('sys.stdout', output):
                runpy.run_path(str(ROOT / 'plugins/aerospace-total-memory/storage.py'), run_name='__main__')
            value = json.loads(output.getvalue())
            self.assertEqual(value['integrity'], 'PENDING_FULL_CHECK')
            self.assertFalse(value['integrityVerified'])
            launch.assert_called_once()

    def test_integrity_cache_invalidates_after_write_and_force(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'memory.sqlite'
            db = sqlite3.connect(path)
            db.execute('CREATE TABLE evidence(value TEXT)')
            db.commit()
            wrapper = Mock(wraps=db)
            cache = Path(temp) / 'cache'
            self.assertEqual(verified_integrity(wrapper, path, cache)[0], 'ok')
            checks = wrapper.execute.call_count
            self.assertTrue(verified_integrity(wrapper, path, cache)[1]['cached'])
            self.assertEqual(wrapper.execute.call_count, checks)
            db.execute('INSERT INTO evidence VALUES(?)', ('actual new evidence',))
            db.commit()
            self.assertFalse(verified_integrity(wrapper, path, cache)[1]['cached'])
            self.assertGreater(wrapper.execute.call_count, checks)
            self.assertFalse(verified_integrity(wrapper, path, cache, force=True)[1]['cached'])
            db.close()

    def test_wal_write_invalidates_integrity_cache(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'memory.sqlite'
            db = sqlite3.connect(path)
            db.execute('PRAGMA journal_mode=WAL')
            db.execute('CREATE TABLE evidence(value TEXT)')
            db.commit()
            cache = Path(temp) / 'cache'
            verified_integrity(db, path, cache)
            self.assertTrue(verified_integrity(db, path, cache)[1]['cached'])
            other = sqlite3.connect(path)
            other.execute('INSERT INTO evidence VALUES(?)', ('external WAL write',))
            other.commit()
            self.assertFalse(verified_integrity(db, path, cache)[1]['cached'])
            other.close()
            db.close()

    def test_integrity_error_is_never_converted_to_ok(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'memory.sqlite'
            path.write_bytes(b'fixture')
            connection = Mock()
            connection.execute.return_value.fetchall.return_value = [('bad page 7',), ('bad page 8',)]
            self.assertIn('bad page 8', verified_integrity(connection, path, temp)[0])
            self.assertIn('bad page 7', verified_integrity(connection, path, temp)[0])

    def test_source_batch_failure_returns_no_partial_batch_or_cursor(self):
        db = sqlite3.connect(':memory:')
        db.row_factory = sqlite3.Row
        db.execute('CREATE TABLE healthy(value TEXT)')
        db.execute("INSERT INTO healthy VALUES('retained')")
        cursors = {'economy:healthy': 0, 'economy:missing': 17}
        with self.assertRaises(SourceReadError):
            read_source_batches('economy', db, ['healthy', 'missing'], cursors, 16)
        self.assertEqual(cursors, {'economy:healthy': 0, 'economy:missing': 17})
        self.assertEqual(read_source_batches('organism', db, ['healthy'], {}, 16)[0][3][0]['value'], 'retained')
        db.close()

    def test_read_only_storage_preserves_file_and_missing_schema(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'memory.sqlite'
            db = sqlite3.connect(path)
            for table in ['source_records', 'fused_knowledge', 'ai_sessions', 'recycle_batches', 'meta']:
                db.execute('CREATE TABLE ' + table + '(id TEXT)')
            db.commit()
            db.close()
            before = hashlib.sha256(path.read_bytes()).hexdigest()
            result = subprocess.run([sys.executable, str(ROOT / 'plugins/aerospace-total-memory/storage.py'), str(path)], input=json.dumps({'command': 'audit'}), text=True, capture_output=True, timeout=20)
            self.assertEqual(result.returncode, 0, result.stderr)
            value = json.loads(result.stdout)
            self.assertEqual((value['integrity'], value['access']), ('ok', 'READ_ONLY'))
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), before)
            db = sqlite3.connect(path)
            db.execute('DROP TABLE meta')
            db.execute('DROP TABLE fused_knowledge')
            db.commit()
            db.close()
            result = subprocess.run([sys.executable, str(ROOT / 'plugins/aerospace-total-memory/storage.py'), str(path)], input=json.dumps({'command': 'audit'}), text=True, capture_output=True, timeout=20)
            self.assertNotEqual(result.returncode, 0)
            db = sqlite3.connect(path)
            self.assertIsNone(db.execute("SELECT name FROM sqlite_master WHERE name='fused_knowledge'").fetchone())
            db.close()

    def test_real_study_skips_bad_source_preserves_cursors_and_is_idempotent(self):
        with tempfile.TemporaryDirectory() as temp:
            folder = Path(temp)
            study = folder / 'study'
            study.mkdir()
            paths = {role: str(folder / (role + '.sqlite')) for role in ['organism', 'gamedevs', 'economy', 'sevenbee', 'universal', 'aerospace']}
            sources = {'organism': ['normalized_experience_sources', 'learning_experiences', 'strategic_learning', 'universal_memory', 'counterfactual_learning'], 'gamedevs': ['learning_reports'], 'sevenbee': ['normalized_experience_sources', 'universal_memory', 'bee_learning_attribution', 'counterfactual_learning']}
            for role, tables in sources.items():
                with closing(sqlite3.connect(paths[role])) as db:
                    for table in tables:
                        db.execute('CREATE TABLE ' + table + '(payload TEXT)')
                    db.execute('INSERT INTO ' + tables[0] + ' VALUES(?)', ('retained healthy evidence',))
                    db.commit()
            # Existing but unreadable Economy is a real SQLite failure, not a reset.
            Path(paths['economy']).write_bytes(b'corrupt original database')
            original = Path(paths['economy']).read_bytes()
            with closing(sqlite3.connect(paths['universal'])) as db:
                db.execute('CREATE TABLE universal_memory(memory_key TEXT UNIQUE,category TEXT,quality REAL,uses INTEGER,created_at TEXT,updated_at TEXT,payload_json TEXT,source_snapshot_hash TEXT)')
            with closing(sqlite3.connect(paths['aerospace'])) as db:
                db.execute('CREATE TABLE source_records(id TEXT PRIMARY KEY,source TEXT,domain TEXT,observed_at INTEGER,payload TEXT,payload_hash TEXT,confidence REAL,evidence TEXT)')
                db.execute('CREATE TABLE fused_knowledge(id TEXT PRIMARY KEY,created_at INTEGER,topic TEXT,synthesis TEXT,sources TEXT,confidence REAL,contradictions TEXT,ai_status TEXT)')
            (study / 'study_cursor.json').write_text(json.dumps({'economy:observations': 123}))
            config = folder / 'topology.json'
            config.write_text(json.dumps({'paths': paths, 'study': str(study), 'studyBatch': 16, 'legacyArchivesEnabled': False}))
            def run():
                result = subprocess.run([sys.executable, str(ROOT / 'server/learning/study_memories.py'), str(config)], text=True, capture_output=True, timeout=20)
                self.assertEqual(result.returncode, 0, result.stderr)
                return json.loads(result.stdout)
            first = run()
            self.assertEqual(first['status'], 'DEGRADED')
            self.assertEqual(first['sourceErrors'][0]['source'], 'economy')
            self.assertEqual(first['universalInserted'], 3)
            self.assertEqual(first['aerospaceInserted'], 3)
            self.assertEqual(json.loads((study / 'study_cursor.json').read_text())['economy:observations'], 123)
            self.assertEqual(Path(paths['economy']).read_bytes(), original)
            run()
            third = run()  # circular re-read must not duplicate old evidence
            self.assertEqual(third['universalInserted'], 0)
            with closing(sqlite3.connect(paths['universal'])) as db:
                self.assertEqual(db.execute('SELECT count(*) FROM universal_memory').fetchone()[0], 3)


if __name__ == '__main__':
    unittest.main()
