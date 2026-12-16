# Planted bug: a write with the same token as the highest is rejected (<= instead of <), so the lock holder cannot write twice.
"""sd-079 Fencing tokens: the storage rejects any write whose token is below the highest it has seen."""


def solve(input):
    highest = None
    value = None
    results = []
    for w in input["writes"]:
        t = w["token"]
        if isinstance(t, bool) or t != int(t) or t < 0:
            raise ValueError(f"{w['client']}: token must be a non-negative whole number")
        if highest is not None and t <= highest:
            results.append("rejected")
            continue
        highest = t
        value = w["value"]
        results.append("accepted")
    return {"results": results, "value": value, "highestToken": highest}
