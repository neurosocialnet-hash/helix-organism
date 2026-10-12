"""Audited SMA-cross policy adapted from kernc/backtesting.py; PAPER long only.
Source commit ca2e2611621e472542ba90f7243a1fa06a7d7108, AGPL-3.0.
No RCT, VFB, orders, confidence probabilities or financial state writes here.
"""
import math,time
FAST,SLOW=10,20
SOURCE={'repo':'kernc/backtesting.py','commit':'ca2e2611621e472542ba90f7243a1fa06a7d7108','path':'doc/examples/Quick Start User Guide.py','license':'AGPL-3.0','adaptation':'SMA_10_20_LONG_ONLY_EXISTING_PAPER_EXECUTOR'}

def signals(candles,now=None,interval_ms=60000):
 now=time.time()*1000 if now is None else now
 if not candles or interval_ms<=0:return False,False,'GITHUB_OHLC_MISSING'
 try:
  stamps=[float(c['t']) for c in candles]
  closes=[float(c['c']) for c in candles]
  if any(not math.isfinite(t) for t in stamps) or any(not math.isfinite(p) or p<=0 for p in closes):return False,False,'GITHUB_OHLC_INVALID'
  if any(b<=a for a,b in zip(stamps,stamps[1:])):return False,False,'GITHUB_OHLC_UNORDERED'
  if stamps[-1]+interval_ms>now:return False,False,'GITHUB_OHLC_NOT_CLOSED'
  if now-(stamps[-1]+interval_ms)>2*interval_ms:return False,False,'GITHUB_OHLC_STALE'
  if len(closes)<SLOW+1:return False,False,'GITHUB_OHLC_WARMUP'
  if any(b-a!=interval_ms for a,b in zip(stamps[-SLOW-1:],stamps[-SLOW:])):return False,False,'GITHUB_OHLC_GAPS'
  previous_fast=sum(closes[-FAST-1:-1])/FAST;previous_slow=sum(closes[-SLOW-1:-1])/SLOW
  fast=sum(closes[-FAST:])/FAST;slow=sum(closes[-SLOW:])/SLOW
  entry=previous_fast<previous_slow and fast>slow
  exit=previous_fast>previous_slow and fast<slow
  return entry,exit,'GITHUB_SMA_ENTRY' if entry else 'GITHUB_SMA_EXIT' if exit else 'GITHUB_SMA_NO_CROSS'
 except (KeyError,TypeError,ValueError):return False,False,'GITHUB_OHLC_INVALID'

def definitions(previous):
 # Keep seven identities and risk budgets; they are correlated replicas, not seven independent bots.
 return [{**d,'id':'GITHUB_SMA_10_20_'+d['beeAssignment'][0],'name':'GITHUB SMA 10/20 · '+d['beeAssignment'][0],
          'family':'GITHUB_SMA_CROSS','indicators':[{'type':'SMA','period':FAST},{'type':'SMA','period':SLOW}],
          'source':SOURCE,'confidenceValidated':False} for d in previous]
