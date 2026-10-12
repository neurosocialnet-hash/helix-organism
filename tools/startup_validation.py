"""Read-only startup verdicts. Availability is not evidence of database integrity."""

def validate_module(name, value):
    if value.get('available') is False or value.get('error'):
        raise RuntimeError(str(value.get('error') or name + ' unavailable'))
    if name in ('Organism Memory', 'Finance', 'Aerospace') and value.get('integrity') != 'ok':
        raise RuntimeError(name + ': memory integrity not confirmed')
    if name == 'Backend':
        if value.get('services', {}).get('executionLocked') is not True:
            raise RuntimeError('REAL execution must remain locked')
    if name == '7BEE':
        if value.get('mode') != 'PAPER' or value.get('memory', {}).get('readOnly') is not True:
            raise RuntimeError('7BEE requires PAPER and read-only Organism memory')
    return value


def startup_verdict(modules):
    failed = [name for name, state in modules.items() if state['status'] != 'PASS']
    if not failed:
        return 'PASS', []
    # An unavailable Economy source is reported explicitly; it cannot claim PASS.
    return ('DEGRADED' if failed == ['Economy'] else 'FAILED'), failed
