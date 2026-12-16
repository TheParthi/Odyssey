# Planted bug: a successful call does not reset the consecutive-failure count.
"""sd-114 Circuit breaker: open after threshold consecutive failures, reject until the cooldown, then allow one trial call."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    threshold, cooldown = input["threshold"], input["cooldown"]
    if not _is_whole(threshold) or threshold < 1 or not cooldown > 0:
        raise ValueError("threshold must be ≥ 1 and cooldown > 0")
    state = "closed"
    failures = 0
    opened_at = 0
    results = []
    states = []
    for c in input["calls"]:
        t, ok = c["t"], c["ok"]
        if state == "open" and t >= opened_at + cooldown:
            state = "half-open"
        if state == "open":
            results.append("reject")
        else:
            results.append("pass")
            if state == "half-open":
                if ok:
                    state, failures = "closed", 0
                else:
                    state, opened_at = "open", t
            else:
                failures = failures if ok else failures + 1
                if failures >= threshold:
                    state, opened_at = "open", t
        states.append(state)
    return {"results": results, "states": states}
