# Planted bug: a window with no data counts as healthy instead of resetting the streak.
"""sd-130 Canary health windows: promote after a streak of healthy windows, roll back after a streak of unhealthy ones; no data resets the healthy streak."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    threshold, promote_after, rollback_after = input["threshold"], input["promoteAfter"], input["rollbackAfter"]
    if not _is_whole(promote_after) or promote_after < 1 or not _is_whole(rollback_after) or rollback_after < 1:
        raise ValueError("promoteAfter and rollbackAfter must be whole numbers ≥ 1")
    good = bad = 0
    state = "observing"
    states = []
    for i, w in enumerate(input["windows"]):
        if w is not None and not 0 <= w <= 1:
            raise ValueError(f"Window {i}: error rate must be in [0, 1]")
        if w is None:
            good += 1
        elif w > threshold:
            bad, good = bad + 1, 0
        else:
            good, bad = good + 1, 0
        if good >= promote_after:
            state = "promoted"
        elif bad >= rollback_after:
            state = "rolled-back"
        states.append(state)
        if state != "observing":
            return {"final": state, "decidedAt": i, "states": states}
    return {"final": state, "decidedAt": None, "states": states}
