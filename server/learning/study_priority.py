"""Prioritize verified completed PAPER episodes without advancing the ordinary cursor."""
import hashlib
import json
import math


def aerospace_identity(row):
    digest = hashlib.sha256(row['payload_json'].encode()).hexdigest()
    return 'UNIVERSAL:' + row['memory_key'] + ':' + digest


def select_aerospace_rows(universal, aerospace, cursor, batch):
    ordinary = universal.execute(
        'SELECT rowid AS _study_rowid,* FROM universal_memory WHERE rowid>? ORDER BY rowid LIMIT ?',
        (cursor, batch * 4),
    ).fetchall()
    next_cursor = ordinary[-1]['_study_rowid'] if ordinary else 0
    selected = list(ordinary)
    identities = {aerospace_identity(row) for row in selected}
    candidates = universal.execute(
        "SELECT rowid AS _study_rowid,* FROM universal_memory WHERE category IN ('STUDY_SEVENBEE','STUDY_ORGANISM') "
        "AND payload_json LIKE '%CLOSED_PAPER_RESULT%' ORDER BY rowid DESC LIMIT ?",
        (batch * 4,),
    ).fetchall()
    added = 0
    for row in candidates:
        try:
            entry = json.loads(row['payload_json'])
            provenance = entry['provenance']
            trace = json.loads(entry['record']['evidence_json'])
            pnl = trace.get('monetaryPnl')
            evidence=trace.get('evidence',{})
            sevenbee=provenance.get('source')=='sevenbee' and trace.get('origin')=='SEVENBEE_CLOSED_PAPER' and evidence.get('positionClosed') is True
            finance_key=trace.get('provenance',{}).get('financeEventKey')
            helix=(provenance.get('source')=='organism' and trace.get('origin')=='BEE_TRACE'
                   and trace.get('timing')=='FINANCE_CONFIRMED_POSITION_CLOSURE'
                   and isinstance(finance_key,str) and bool(finance_key)
                   and trace.get('orderId')=='CLOSED:'+finance_key)
            valid = (
                (sevenbee or helix)
                and provenance.get('sourceTable') == 'normalized_experience_sources'
                and provenance.get('inferredExecution') is False
                and trace.get('financialTrade') is True
                and trace.get('action') == 'SELL'
                and trace.get('evidence', {}).get('kind') == 'CLOSED_PAPER_RESULT'
                and isinstance(pnl, (float, int)) and not isinstance(pnl, bool)
                and math.isfinite(pnl)
            )
        except (KeyError, ValueError, TypeError, AttributeError):
            continue
        identity = aerospace_identity(row)
        if not valid or identity in identities:
            continue
        if aerospace.execute('SELECT 1 FROM source_records WHERE id=?', (identity,)).fetchone():
            continue
        selected.append(row)
        identities.add(identity)
        added += 1
        if added >= batch:
            break
    return selected, next_cursor, added
