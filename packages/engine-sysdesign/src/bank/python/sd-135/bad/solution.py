# Planted bug: the pending start time is reset on every breaching sample, so the condition never "holds" long enough.
"""sd-135 Alert with a for-duration: inactive → pending when the value crosses the threshold, firing once it has held for forDuration."""
import math


def solve(input):
    if not input["forDuration"] >= 0:
        raise ValueError("forDuration must be ≥ 0")
    state = "inactive"
    since = 0
    last_t = -math.inf
    fired_at = []
    states = []
    for s in input["samples"]:
        t, value = s["t"], s["value"]
        if t <= last_t:
            raise ValueError("Samples must have increasing times")
        last_t = t
        if value <= input["threshold"]:
            state = "inactive"
        else:
            if state == "inactive":
                state = "pending"
            if state == "pending":
                since = t
            if state == "pending" and t - since >= input["forDuration"]:
                state = "firing"
                fired_at.append(t)
        states.append(state)
    return {"states": states, "firedAt": fired_at}
