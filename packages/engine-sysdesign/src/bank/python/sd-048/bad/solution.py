# Planted bug: each stored value is the plain delta, not the delta of deltas.
"""sd-048 Delta-of-delta timestamp encoding (Gorilla): first value, first delta, then changes in the delta."""


def solve(input):
    ts = input["timestamps"]
    for i, t in enumerate(ts):
        if isinstance(t, bool) or t != int(t):
            raise ValueError("timestamps must be whole seconds")
        if i > 0 and t < ts[i - 1]:
            raise ValueError("timestamps must not go backwards")
    ts = [int(t) for t in ts]
    dods = [ts[i] - ts[i - 1] for i in range(2, len(ts))]
    return {
        "first": ts[0] if ts else None,
        "firstDelta": ts[1] - ts[0] if len(ts) > 1 else None,
        "deltaOfDeltas": dods,
        "zeros": sum(1 for d in dods if d == 0),
    }
