"""Start the existing PAPER loop after checking the 7Bee account contract."""
def ensure_paper_running(get_state, set_running):
    state = get_state()
    if state.get('mode') != 'PAPER' or state.get('memory', {}).get('readOnly') is not True:
        raise RuntimeError('7BEE_STARTUP_CONTRACT: PAPER and read-only Organism memory required')
    if state.get('error'):
        raise RuntimeError('7BEE_STARTUP_ERROR: ' + str(state['error']))
    if state.get('running') is True:
        return state
    set_running(True)
    state = get_state()
    if state.get('mode') != 'PAPER' or state.get('memory', {}).get('readOnly') is not True or state.get('running') is not True:
        raise RuntimeError('7BEE_STARTUP_NOT_CONFIRMED')
    return state
