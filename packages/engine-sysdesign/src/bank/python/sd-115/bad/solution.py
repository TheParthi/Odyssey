# Planted bug: an instance expires only strictly after its lease ends, so it is still listed at the expiry instant.
"""sd-115 Lease-based service registry: instances expire unless they heartbeat within the ttl."""
import math


def solve(input):
    ttl = input["ttl"]
    if not ttl > 0:
        raise ValueError("ttl must be positive")
    entries = {}
    last_t = -math.inf
    results = []
    for o in input["ops"]:
        t = o["t"]
        if t < last_t:
            raise ValueError("Operations must be in time order")
        last_t = t
        entries = {k: e for k, e in entries.items() if t <= e["until"]}
        if o["op"] == "register":
            entries[o["instance"]] = {"service": o["service"], "until": t + ttl}
            out = "ok"
        elif o["op"] == "heartbeat":
            e = entries.get(o["instance"])
            if e is None:
                out = "expired: re-register"
            else:
                e["until"] = t + ttl
                out = "ok"
        elif o["op"] == "deregister":
            out = "ok" if entries.pop(o["instance"], None) is not None else "unknown"
        else:
            out = ",".join(sorted(k for k, e in entries.items() if e["service"] == o["service"])) or "none"
        results.append(out)
    return results
