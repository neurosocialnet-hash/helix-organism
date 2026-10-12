from contextlib import closing
import json
from pathlib import Path
import sqlite3
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
import remove_corrupt_economy as cleanup


class CorruptEconomyRemovalTests(unittest.TestCase):
    def fixture(self, path, corrupt=True):
        with closing(sqlite3.connect(path)) as db:
            db.executescript('CREATE TABLE config(id INTEGER PRIMARY KEY CHECK(id=1),payload TEXT NOT NULL);CREATE TABLE runs(id TEXT PRIMARY KEY,payload TEXT NOT NULL);CREATE TABLE observations(id TEXT PRIMARY KEY,payload TEXT);CREATE TABLE world_states(id TEXT PRIMARY KEY,payload TEXT);')
            db.execute('INSERT INTO config VALUES(1,?)', (json.dumps({'enabled': False, 'intervalSeconds': 900}),))
            db.execute('INSERT INTO runs(rowid,id,payload) VALUES(17,?,?)', ('historical-run', '{"status":"PARTIAL","finishedAt":"2026-10-08"}'))
            db.execute('INSERT INTO observations VALUES(?,?)', ('old-observation', '{}'))
            db.execute('INSERT INTO world_states VALUES(?,?)', ('old-world', '{}'))
            db.commit()
            page_size = db.execute('PRAGMA page_size').fetchone()[0]
            pages = [db.execute('SELECT rootpage FROM sqlite_master WHERE name=?', (name,)).fetchone()[0] for name in cleanup.CORRUPT_TABLES]
        if corrupt:
            with path.open('r+b') as stream:
                for page in pages:
                    stream.seek((page - 1) * page_size)
                    stream.write(b'\xff')

    def test_staging_clears_only_bad_tables_and_preserves_original(self):
        with tempfile.TemporaryDirectory() as temp:
            source = Path(temp) / 'economy.sqlite'
            self.fixture(source)
            original = source.read_bytes()
            manifest = cleanup.prepare(source, Path(temp) / 'stage')
            self.assertEqual(manifest['status'], 'PREPARED_NOT_INSTALLED')
            self.assertEqual(source.read_bytes(), original)
            self.assertEqual(manifest['retainedTables'], {'config': 1, 'runs': 1})
            with closing(cleanup.read_database(manifest['candidate'])) as db:
                self.assertEqual(db.execute('SELECT rowid,id FROM runs').fetchall(), [(17, 'historical-run')])
                self.assertEqual(db.execute('PRAGMA integrity_check').fetchall(), [('ok',)])
                self.assertEqual(db.execute('SELECT count(*) FROM observations').fetchone()[0], 0)
                self.assertEqual(db.execute('SELECT count(*) FROM world_states').fetchone()[0], 0)

    def test_healthy_source_is_not_discarded(self):
        with tempfile.TemporaryDirectory() as temp:
            source = Path(temp) / 'economy.sqlite'
            self.fixture(source, corrupt=False)
            with self.assertRaisesRegex(RuntimeError, 'corruption not confirmed'):
                cleanup.prepare(source, Path(temp) / 'stage')

    def test_install_refuses_running_backend(self):
        with tempfile.TemporaryDirectory() as temp:
            source = Path(temp) / 'economy.sqlite'
            self.fixture(source)
            manifest = cleanup.prepare(source, Path(temp) / 'stage')
            before = source.read_bytes()
            with patch.object(cleanup, 'EXPECTED', source), patch('socket.socket') as socket:
                socket.return_value.__enter__.return_value.connect_ex.return_value = 0
                with self.assertRaisesRegex(RuntimeError, 'Stop the verified Helix backend'):
                    cleanup.install(manifest)
            self.assertEqual(source.read_bytes(), before)

    def test_install_retains_corrupt_archive_and_healthy_state(self):
        with tempfile.TemporaryDirectory() as temp:
            source = Path(temp) / 'economy.sqlite'
            self.fixture(source)
            manifest = cleanup.prepare(source, Path(temp) / 'stage')
            original = source.read_bytes()
            with patch.object(cleanup, 'EXPECTED', source), patch('socket.socket') as socket:
                socket.return_value.__enter__.return_value.connect_ex.return_value = 1
                result = cleanup.install(manifest)
            self.assertEqual(result['status'], 'INSTALLED')
            self.assertEqual(Path(result['retiredCorruptDatabase']).read_bytes(), original)
            cleanup.verify_candidate(source, manifest['retainedTablesSha256'])

    def test_changed_candidate_cannot_be_installed(self):
        with tempfile.TemporaryDirectory() as temp:
            source = Path(temp) / 'economy.sqlite'
            self.fixture(source)
            manifest = cleanup.prepare(source, Path(temp) / 'stage')
            before = source.read_bytes()
            with Path(manifest['candidate']).open('ab') as stream:
                stream.write(b'tampering')
            with patch.object(cleanup, 'EXPECTED', source), patch('socket.socket') as socket:
                socket.return_value.__enter__.return_value.connect_ex.return_value = 1
                with self.assertRaisesRegex(RuntimeError, 'Candidate changed'):
                    cleanup.install(manifest)
            self.assertEqual(source.read_bytes(), before)

    def test_unknown_tables_prevent_data_loss(self):
        with tempfile.TemporaryDirectory() as temp:
            source = Path(temp) / 'economy.sqlite'
            self.fixture(source)
            with closing(sqlite3.connect(source)) as db:
                db.execute('CREATE TABLE unknown_history(payload TEXT)')
                db.commit()
            with self.assertRaisesRegex(RuntimeError, 'Unexpected schema'):
                cleanup.prepare(source, Path(temp) / 'stage')


if __name__ == '__main__':
    unittest.main()
