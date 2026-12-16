# Planted bug: two documents become candidates only if every band matches, not any band.
"""sd-111 MinHash + LSH banding: documents sharing any identical signature band become candidate pairs."""
import math


def _round3(x):
    return math.floor(x * 1000 + 0.5) / 1000


def solve(input):
    docs, hashes, p, bands = input["docs"], input["hashes"], input["p"], input["bands"]
    rows = len(hashes) / bands if bands != 0 else math.inf
    if not (math.isfinite(rows) and float(rows).is_integer()) or rows < 1:
        raise ValueError("The number of hashes must be a multiple of bands")
    rows = int(rows)
    ids = sorted(docs)
    sig = {i: [min((math.fmod(a * x + b, p) for x in docs[i]), default=math.inf) for a, b in hashes] for i in ids}
    out = []
    for i, x in enumerate(ids):
        for y in ids[i + 1 :]:
            sx, sy = sig[x], sig[y]
            if not all(sx[k * rows : (k + 1) * rows] == sy[k * rows : (k + 1) * rows] for k in range(int(bands))):
                continue
            estimate = sum(1 for u, v in zip(sx, sy) if u == v) / len(sx)
            set_x, set_y = set(docs[x]), set(docs[y])
            jaccard = len(set_x & set_y) / len(set_x | set_y)
            out.append({"a": x, "b": y, "estimate": _round3(estimate), "jaccard": _round3(jaccard)})
    return out
