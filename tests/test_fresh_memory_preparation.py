import importlib.util
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('fresh_preparation', ROOT / 'tools/prepare_fresh_missing_memories.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class FreshMemoryTests(unittest.TestCase):
    def test_empty_schema_keeps_indexes_and_has_no_rows(self):
        with tempfile.TemporaryDirectory() as temp:
            target = Path(temp) / 'empty.sqlite'
            result = module.empty_database(target, [
                'CREATE TABLE memory(id INTEGER PRIMARY KEY, evidence TEXT)',
                'CREATE INDEX evidence_index ON memory(evidence)',
            ])
            self.assertEqual(result['counts'], {'memory': 0})
            self.assertEqual(result['integrity'], 'ok')
            self.assertTrue(any(row[1] == 'evidence_index' for row in result['schema']))
            previous = target.read_bytes()
            with self.assertRaises(RuntimeError):
                module.empty_database(target, [])
            self.assertEqual(target.read_bytes(), previous)

    def test_pause_prevents_any_memory_or_cursor_write(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            pause = root / 'checkpoints/fresh-memory-20261011/consolidation-paused.json'
            pause.parent.mkdir(parents=True)
            pause.write_text('{}')
            config = root / 'config.json'
            config.write_text(json.dumps({'project': str(root), 'paths': {}, 'study': str(root / 'missing-study')}))
            run = subprocess.run([sys.executable, str(ROOT / 'server/learning/study_memories.py'), str(config)],
                                 capture_output=True, text=True, check=True)
            result = json.loads(run.stdout)
            self.assertEqual(result['reason'], 'USER_REQUEST_FRESH_MEMORY_SESSION')
            self.assertEqual(result['databaseWrites'], 0)
            self.assertFalse((root / 'missing-study').exists())


if __name__ == '__main__':
    unittest.main()
