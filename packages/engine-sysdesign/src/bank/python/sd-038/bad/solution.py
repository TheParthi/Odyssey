# Planted bug: the binary search finds the first event at or after the cursor, so the cursor's own event is sent again.
"""sd-038 Long-poll cursor: binary search for the first event after the cursor, return up to `limit`."""
from bisect import bisect_left


def solve(input):
    log = input["log"]
    for i in range(1, len(log)):
        if log[i] <= log[i - 1]:
            raise ValueError("log must be strictly increasing")
    out = []
    for p in input["polls"]:
        limit = p["limit"]
        if isinstance(limit, bool) or limit != int(limit) or limit < 1:
            raise ValueError("limit must be a whole number ≥ 1")
        start = bisect_left(log, p["cursor"])
        events = log[start:start + int(limit)]
        out.append({"events": events, "nextCursor": events[-1] if events else p["cursor"], "wouldWait": not events})
    return out
