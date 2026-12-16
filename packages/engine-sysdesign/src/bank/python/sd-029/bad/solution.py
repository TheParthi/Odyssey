# Planted bug: a request exactly one window old still counts (< instead of <=).
"""sd-029 Sliding-log rate limiter: allow when fewer than `limit` requests in (at - window, at]."""
from collections import deque
import math


def solve(input):
    limit, w = input["limit"], input["windowSeconds"]
    if isinstance(limit, bool) or limit != int(limit) or limit < 1 or not w > 0:
        raise ValueError("limit must be a whole number ≥ 1 and windowSeconds positive")
    logs = {}
    last = -math.inf
    out = []
    for r in input["requests"]:
        at = r["at"]
        if at < last:
            raise ValueError("Requests must be in time order")
        last = at
        log = logs.setdefault(r["client"], deque())
        while log and log[0] < at - w:
            log.popleft()
        allowed = len(log) < limit
        if allowed:
            log.append(at)
        out.append(allowed)
    return out
