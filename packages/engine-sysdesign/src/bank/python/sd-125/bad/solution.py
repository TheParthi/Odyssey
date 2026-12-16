# Planted bug: a window is closed only once the watermark passes its end, not when it reaches it.
"""sd-125 Tumbling windows with a watermark: events for windows already closed (end ≤ maxT − lateness) are dropped."""
import math


def solve(input):
    size, lateness = input["size"], input["lateness"]
    if not size > 0 or lateness < 0:
        raise ValueError("size must be positive and lateness non-negative")
    acc = {}
    max_t = -math.inf
    dropped = 0
    for t, v in input["events"]:
        max_t = max(max_t, t)
        watermark = max_t - lateness
        start = math.floor(t / size) * size
        if start + size < watermark:
            dropped += 1
            continue
        count, total, top = acc.get(start, (0, 0, -math.inf))
        acc[start] = (count + 1, total + v, max(top, v))
    windows = []
    if acc:
        s, hi = min(acc), max(acc)
        while s <= hi:
            w = acc.get(s)
            windows.append([s, 0, 0, None] if w is None else [s, *w])
            s += size
    return {"windows": windows, "dropped": dropped}
