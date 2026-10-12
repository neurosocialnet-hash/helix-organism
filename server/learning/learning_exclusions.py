"""Explicit maintenance exclusions for reviewed pre-fix HELIX PAPER episodes only."""
import json,pathlib
path=pathlib.Path(__file__).resolve().parents[2]/'src/organism/invalidatedPaperLearning.json'
TOKENS=frozenset(json.loads(path.read_text(encoding='utf-8-sig'))['excludedIdentifiers']) if path.exists() else frozenset()
def excluded(value):
    if not TOKENS:return False
    if isinstance(value,dict):return any(excluded(v) for v in value.values())
    if isinstance(value,list):return any(excluded(v) for v in value)
    if isinstance(value,str):
        if value in TOKENS or value.removeprefix('CLOSED:') in TOKENS:return True
        if value[:1] in ['{','['] and any(token in value for token in TOKENS):
            try:return excluded(json.loads(value))
            except ValueError:pass
    return False
