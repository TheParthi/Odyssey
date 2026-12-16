# Planted bug: the label dropped is the one that leaves the most series, not the fewest.
"""sd-140 Label cardinality budget: greedily drop the label whose removal leaves the fewest series until under budget."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    samples, budget = input["samples"], input["budget"]
    if not _is_whole(budget) or budget < 1:
        raise ValueError("Budget must be a positive integer")

    def series(labels):
        return len({",".join(f"{l}={s.get(l) or ''}" for l in labels) for s in samples})

    kept = sorted({k for s in samples for k in s})
    before = series(kept)
    dropped = []
    now = before
    while now > budget and kept:
        best, best_count = kept[0], float("inf")
        for l in kept:
            count = series([k for k in kept if k != l])
            if best_count == float("inf") or count > best_count:
                best, best_count = l, count
        kept = [k for k in kept if k != best]
        dropped.append(best)
        now = best_count
    return {"before": before, "after": now, "dropped": dropped}
