# Planted bug: a quadrant holding exactly capacity points still splits (< instead of <=).
"""sd-107 Point quadtree: split a quadrant holding more than capacity points into four, until maxDepth."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    x0, y0, size = input["x0"], input["y0"], input["size"]
    capacity, max_depth = input["capacity"], input["maxDepth"]
    if not size > 0 or not _is_whole(capacity) or capacity < 1 or not _is_whole(max_depth) or max_depth < 0:
        raise ValueError("size > 0, capacity ≥ 1 and maxDepth ≥ 0 are required")
    for x, y in input["points"]:
        if x < x0 or x >= x0 + size or y < y0 or y >= y0 + size:
            raise ValueError(f"Point ({x}, {y}) is outside the region")
    out = {"leaves": 0, "nonEmptyLeaves": 0, "depth": 0, "overfull": 0}

    def build(x, y, s, d, pts):
        if len(pts) < capacity or d == max_depth:
            out["leaves"] += 1
            if pts:
                out["nonEmptyLeaves"] += 1
            if len(pts) > capacity:
                out["overfull"] += 1
            out["depth"] = max(out["depth"], d)
            return
        h = s / 2
        mx, my = x + h, y + h
        build(x, y, h, d + 1, [p for p in pts if p[0] < mx and p[1] < my])
        build(mx, y, h, d + 1, [p for p in pts if p[0] >= mx and p[1] < my])
        build(x, my, h, d + 1, [p for p in pts if p[0] < mx and p[1] >= my])
        build(mx, my, h, d + 1, [p for p in pts if p[0] >= mx and p[1] >= my])

    build(x0, y0, size, 0, input["points"])
    return out
