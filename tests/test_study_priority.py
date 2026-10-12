import json
import sqlite3
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'server' / 'learning'))
from study_priority import aerospace_identity, select_aerospace_rows


class PriorityTests(unittest.TestCase):
    def setUp(self):
        self.u = sqlite3.connect(':memory:')
        self.u.row_factory = sqlite3.Row
        self.a = sqlite3.connect(':memory:')
        self.u.execute('CREATE TABLE universal_memory(memory_key TEXT, category TEXT, payload_json TEXT)')
        self.a.execute('CREATE TABLE source_records(id TEXT PRIMARY KEY)')
        for i in range(12):
            self.u.execute('INSERT INTO universal_memory VALUES(?,?,?)', (str(i), 'OLD', '{}'))

    def tearDown(self):
        self.u.close()
        self.a.close()

    def episode(self, **changes):
        trace = dict(origin='SEVENBEE_CLOSED_PAPER', financialTrade=True, action='SELL', monetaryPnl=-.01,
                     evidence=dict(kind='CLOSED_PAPER_RESULT', positionClosed=True))
        trace.update(changes)
        payload = dict(provenance=dict(source='sevenbee', sourceTable='normalized_experience_sources', inferredExecution=False),
                       record=dict(evidence_json=json.dumps(trace)))
        self.u.execute('INSERT INTO universal_memory VALUES(?,?,?)', ('close', 'STUDY_SEVENBEE', json.dumps(payload)))

    def test_priority_preserves_cursor_and_deduplicates(self):
        self.episode()
        rows, cursor, added = select_aerospace_rows(self.u, self.a, 0, 1)
        self.assertEqual((cursor, added, len(rows)), (4, 1, 5))
        self.assertEqual(rows[-1]['_study_rowid'], 13)
        self.a.execute('INSERT INTO source_records VALUES(?)', (aerospace_identity(rows[-1]),))
        rows, cursor, added = select_aerospace_rows(self.u, self.a, 4, 1)
        self.assertEqual((cursor, added, len(rows)), (8, 0, 4))

    def test_open_nonfinancial_invalid_pnl_are_not_prioritized(self):
        for changes in ({'action': 'BUY'}, {'financialTrade': False}, {'monetaryPnl': None},
                        {'monetaryPnl': True}, {'evidence': {'kind': 'UNREALIZED_PAPER_MARK'}}):
            self.episode(**changes)
        rows, cursor, added = select_aerospace_rows(self.u, self.a, 0, 2)
        self.assertEqual((cursor, added, len(rows)), (8, 0, 8))

    def test_ordinary_episode_is_not_added_twice(self):
        self.episode()
        rows, cursor, added = select_aerospace_rows(self.u, self.a, 12, 1)
        self.assertEqual((cursor, added, len(rows)), (13, 0, 1))

    def test_malformed_record_does_not_interrupt_regular_study(self):
        self.u.execute('INSERT INTO universal_memory VALUES(?,?,?)',
                       ('broken', 'STUDY_SEVENBEE', '{"provenance":"CLOSED_PAPER_RESULT"}'))
        rows, cursor, added = select_aerospace_rows(self.u, self.a, 0, 1)
        self.assertEqual((cursor, added, len(rows)), (4, 0, 4))

    def test_helix_finance_confirmed_result_is_prioritized(self):
        trace=dict(origin='BEE_TRACE',financialTrade=True,action='SELL',monetaryPnl=.035,
                   timing='FINANCE_CONFIRMED_POSITION_CLOSURE',orderId='CLOSED:PAPER:actual',
                   confidence=None,provenance={'financeEventKey':'PAPER:actual'},
                   evidence={'kind':'CLOSED_PAPER_RESULT'})
        payload=dict(provenance=dict(source='organism',sourceTable='normalized_experience_sources',inferredExecution=False),
                     record=dict(evidence_json=json.dumps(trace)))
        self.u.execute('INSERT INTO universal_memory VALUES(?,?,?)',('helix-close','STUDY_ORGANISM',json.dumps(payload)))
        rows,cursor,added=select_aerospace_rows(self.u,self.a,0,1)
        self.assertEqual((cursor,added,len(rows)),(4,1,5))
        stored=json.loads(json.loads(rows[-1]['payload_json'])['record']['evidence_json'])
        self.assertIsNone(stored['confidence'])

    def test_unconfirmed_helix_observation_is_not_prioritized(self):
        trace=dict(origin='BEE_TRACE',financialTrade=True,action='SELL',monetaryPnl=.035,
                   timing='CAUSAL_MARKET_EVALUATION',evidence={'kind':'CLOSED_PAPER_RESULT'})
        payload=dict(provenance=dict(source='organism',sourceTable='normalized_experience_sources',inferredExecution=False),
                     record=dict(evidence_json=json.dumps(trace)))
        self.u.execute('INSERT INTO universal_memory VALUES(?,?,?)',('unconfirmed','STUDY_ORGANISM',json.dumps(payload)))
        rows,cursor,added=select_aerospace_rows(self.u,self.a,0,1)
        self.assertEqual((cursor,added,len(rows)),(4,0,4))


if __name__ == '__main__':
    unittest.main()
