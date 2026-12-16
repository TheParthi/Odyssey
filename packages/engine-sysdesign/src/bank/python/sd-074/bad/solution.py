# Planted bug: storage overhead is computed as m / k (parity only) instead of (k + m) / k.
"""sd-074 Erasure-coded stripe health: k data + m parity fragments; more than m lost means the stripe is lost."""


def solve(input):
    k, m = input["k"], input["m"]
    if any(isinstance(x, bool) or x != int(x) for x in (k, m)) or k < 1 or m < 0:
        raise ValueError("k must be ≥ 1 and m ≥ 0, whole numbers")
    counts = {"healthy": 0, "degraded": 0, "at-risk": 0, "lost": 0}
    health = []
    for i, s in enumerate(input["stripes"]):
        if len(s) != k + m:
            raise ValueError(f"Stripe {i} has {len(s)} fragments, expected {int(k + m)}")
        lost = sum(1 for ok in s if not ok)
        h = "healthy" if lost == 0 else "lost" if lost > m else "at-risk" if lost == m else "degraded"
        counts[h] += 1
        health.append(h)
    return {"health": health, "storageOverhead": m / k, "counts": counts}
