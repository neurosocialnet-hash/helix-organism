"""Exercise the real launcher with failed dependencies and isolated temporary files."""
import io
import json
import os
from pathlib import Path
import runpy
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from startup_validation import validate_module


class StartupValidationTests(unittest.TestCase):
    def run_launcher(self, failure=None):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            roles = ['organism', 'gamedevs', 'economy', 'finance', 'aerospace', 'universal', 'sevenbee']
            paths = {role: str(root / (role + '.sqlite')) for role in roles}
            for path in paths.values():
                Path(path).write_bytes(b'fixture')
            topology = {'project': str(root), 'paths': paths, 'sevenbeeProject': str(root)}
            config = root / 'DNA-Market-Helix/state/memory_topology.json'
            config.parent.mkdir(parents=True)
            config.write_text(json.dumps(topology))
            calls = []

            def urlopen(url, **kwargs):
                calls.append(url)
                value = {'available': True, 'integrity': 'ok'}
                if url.endswith('/memory/topology'):
                    value = {**topology, 'startupMode': 'NORMAL'}
                elif url.endswith('/admin/status'):
                    value = {'services': {'executionLocked': True}}
                elif url.endswith('/api/state'):
                    value = {'mode': 'PAPER', 'running': True, 'memory': {'readOnly': True, 'path': paths['organism']}, 'localMemory': {'path': paths['sevenbee']}}
                    if failure == 'sevenbee':
                        value['error'] = 'upstream timeout'
                elif url.endswith('/learning/status') or url.endswith('/finance/state'):
                    value = {'available': True, 'integrity': 'ok'}
                    if failure == 'organism' and url.endswith('/learning/status'):
                        value['integrity'] = 'database disk image is malformed'
                if failure == 'economy' and url.endswith('/plugins/economy/state'):
                    raise RuntimeError('database disk image is malformed')
                result = io.BytesIO(json.dumps(value).encode())
                result.status = 200
                return result

            with patch.dict(os.environ, {'LOCALAPPDATA': temp}), patch('sys.argv', ['start_topology.py']), patch('urllib.request.urlopen', side_effect=urlopen), patch('socket.socket.connect_ex', return_value=0), patch('time.sleep'), patch('shutil.which', return_value='node'), patch('sys.stdout', new=io.StringIO()):
                try:
                    runpy.run_path(str(ROOT / 'tools/start_topology.py'), run_name='__main__')
                    code = 0
                except SystemExit as error:
                    code = error.code
            return code, json.loads((root / 'MEMORY_STARTUP_VALIDATION.json').read_text()), calls

    def test_healthy_launcher_passes(self):
        code, report, _ = self.run_launcher()
        self.assertEqual((code, report['status']), (0, 'PASS'))

    def test_corrupt_economy_does_not_hide_other_checks(self):
        code, report, calls = self.run_launcher('economy')
        self.assertEqual((code, report['status']), (2, 'DEGRADED'))
        self.assertEqual(report['failedModules'], ['Economy'])
        self.assertEqual(report['modules']['Organism Memory']['status'], 'PASS')
        self.assertTrue(any(url.endswith('/plugins/aerospace/state') for url in calls))

    def test_corrupt_main_memory_cannot_pass(self):
        code, report, _ = self.run_launcher('organism')
        self.assertEqual((code, report['status']), (1, 'FAILED'))

    def test_running_sevenbee_with_error_is_reported_and_checks_continue(self):
        code, report, _ = self.run_launcher('sevenbee')
        self.assertEqual((code, report['status']), (1, 'FAILED'))
        self.assertEqual(report['modules']['7BEE']['status'], 'FAILED')
        self.assertEqual(report['modules']['Finance']['status'], 'PASS')

    def test_real_execution_must_be_locked(self):
        with self.assertRaises(RuntimeError):
            validate_module('Backend', {'services': {'executionLocked': False}})


if __name__ == '__main__':
    unittest.main()
