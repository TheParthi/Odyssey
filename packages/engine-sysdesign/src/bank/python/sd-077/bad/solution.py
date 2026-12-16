# Planted bug: missed beats are rounded up, so a partly elapsed interval already counts as missed.
"""sd-077 Missed heartbeats: whole intervals of silence; at least one is suspect, deadAfter or more is dead."""
import math


def solve(input):
    interval, dead_after, now = input["interval"], input["deadAfter"], input["now"]
    if not interval > 0:
        raise ValueError("interval must be positive")
    if isinstance(dead_after, bool) or dead_after != int(dead_after) or dead_after < 1:
        raise ValueError("deadAfter must be a whole number ≥ 1")
    out = []
    for s in input["lastSeen"]:
        if s["at"] > now:
            raise ValueError(f"{s['node']}: last heartbeat is in the future")
        missed = math.ceil((now - s["at"]) / interval)
        status = "dead" if missed >= dead_after else "suspect" if missed >= 1 else "alive"
        out.append({"node": s["node"], "missed": missed, "status": status})
    return out
