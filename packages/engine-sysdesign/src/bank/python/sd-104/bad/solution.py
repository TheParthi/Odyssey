# Planted bug: the estimate takes the maximum over the rows instead of the minimum.
"""sd-104 Count-min sketch: one counter per row per key; the estimate is the minimum over the rows."""
import math

P = 97


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    width, rows = input["width"], input["rows"]
    if not _is_whole(width) or width < 1:
        raise ValueError("width must be a whole number ≥ 1")
    width = int(width)
    if len(rows) == 0:
        raise ValueError("At least one hash row is needed")
    for k in [*input["stream"], *input["queries"]]:
        if not _is_whole(k) or k < 0:
            raise ValueError("Keys must be non-negative whole numbers")

    def col(r, key):
        return int(math.fmod(math.fmod(r["a"] * key + r["b"], P), width))

    table = [[0] * width for _ in rows]
    for key in input["stream"]:
        for i, r in enumerate(rows):
            table[i][col(r, key)] += 1
    estimates = [max(table[i][col(r, key)] for i, r in enumerate(rows)) for key in input["queries"]]
    return {"estimates": estimates, "table": table}
