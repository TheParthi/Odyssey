# Planted bug: the tolerance is added as an absolute rate instead of a relative increase.
"""sd-127 Canary analysis: promote if the canary error rate is within tolerance of the baseline, roll back if above, wait if too few requests."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    baseline, canary = input["baseline"], input["canary"]
    for name, s in (("baseline", baseline), ("canary", canary)):
        if not _is_whole(s["requests"]) or not _is_whole(s["errors"]) or s["errors"] < 0 or s["errors"] > s["requests"]:
            raise ValueError(f"{name}: errors must be between 0 and requests")
    if baseline["requests"] == 0:
        raise ValueError("baseline needs traffic to compare against")
    if not input["tolerance"] >= 0:
        raise ValueError("tolerance must be ≥ 0")
    baseline_rate = baseline["errors"] / baseline["requests"]
    canary_rate = 0 if canary["requests"] == 0 else canary["errors"] / canary["requests"]
    limit = baseline_rate + input["tolerance"]
    if canary["requests"] < input["minRequests"]:
        decision = "wait"
    else:
        decision = "promote" if canary_rate <= limit else "rollback"
    return {"baselineRate": baseline_rate, "canaryRate": canary_rate, "limit": limit, "decision": decision}
