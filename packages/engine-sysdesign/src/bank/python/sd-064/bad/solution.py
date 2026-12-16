# Planted bug: the cursor compares createdAt only, so rows sharing the cursor's timestamp are skipped.
"""sd-064 Keyset pagination: binary search for the first row after the cursor (createdAt desc, id desc)."""


def comes_after(a, b):
    """a comes after b in (createdAt desc, id desc) order."""
    return a["createdAt"] < b["createdAt"]


def solve(input):
    rows, after, limit = input["rows"], input.get("after"), input["limit"]
    if isinstance(limit, bool) or limit != int(limit) or limit < 1:
        raise ValueError("limit must be a whole number ≥ 1")
    limit = int(limit)
    for i in range(1, len(rows)):
        if not comes_after(rows[i], rows[i - 1]):
            raise ValueError("rows must be sorted by (createdAt desc, id desc) with no duplicates")
    lo = 0
    if after is not None:
        hi = len(rows)
        while lo < hi:
            mid = (lo + hi) // 2
            if not comes_after(rows[mid], after):
                lo = mid + 1
            else:
                hi = mid
    page = rows[lo:lo + limit]
    nxt = None
    if page and lo + limit < len(rows):
        nxt = {"createdAt": page[-1]["createdAt"], "id": page[-1]["id"]}
    return {"page": [r["id"] for r in page], "nextCursor": nxt}
