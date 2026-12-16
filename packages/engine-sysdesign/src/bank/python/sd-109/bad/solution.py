# Planted bug: the running candidate check compares against phi of the whole stream instead of the part seen so far.
"""sd-109 Heavy hitters with a count-min sketch: keep keys whose estimate reaches phi of the stream so far, then re-check at the end."""
import math


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    width, rows, phi = input["width"], input["rows"], input["phi"]
    if not _is_whole(width) or width < 1 or len(rows) == 0:
        raise ValueError("width ≥ 1 and at least one row are required")
    if not 0 < phi <= 1:
        raise ValueError("phi must be in (0, 1]")
    width = int(width)

    def col(r, key):
        return int(math.fmod(math.fmod(r["a"] * key + r["b"], 97), width))

    table = [[0] * width for _ in rows]

    def est(key):
        return min(table[i][col(r, key)] for i, r in enumerate(rows))

    candidates = {}
    seen = 0
    for key in input["stream"]:
        if not _is_whole(key) or key < 0:
            raise ValueError("Keys must be non-negative whole numbers")
        for i, r in enumerate(rows):
            table[i][col(r, key)] += 1
        seen += 1
        if est(key) >= phi * len(input["stream"]):
            candidates[key] = True
    threshold = phi * seen
    hitters = [{"key": k, "estimate": est(k)} for k in candidates]
    hitters = [h for h in hitters if h["estimate"] >= threshold]
    hitters.sort(key=lambda h: (-h["estimate"], h["key"]))
    return {"threshold": threshold, "hitters": hitters}
