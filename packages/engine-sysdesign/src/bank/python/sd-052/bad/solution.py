# Planted bug: a key recreated after expiry restarts at version 1 instead of continuing its history.
"""sd-052 Versioned KV with TTL and CAS: versions never repeat for a key, even after expiry or delete."""
import math


def solve(input):
    live, last_version = {}, {}
    last_t = -math.inf
    out = []
    for o in input["ops"]:
        t, key, op = o["t"], o["key"], o["op"]
        if t < last_t:
            raise ValueError("Operations must be in time order")
        last_t = t
        e = live.get(key)
        if e is not None and e["expiresAt"] is not None and t >= e["expiresAt"]:
            del live[key]
            e = None
        have = 0 if e is None else e["version"]
        if op == "get":
            result = "null" if e is None else f"{e['value']}@v{e['version']}"
        elif op == "delete":
            live.pop(key, None)
            result = "noop" if e is None else "deleted"
        elif op == "cas" and have != o["expect"]:
            result = f"conflict v{have}"
        else:
            version = have + 1
            last_version[key] = version
            if op == "put":
                expires_at = None if o.get("ttl") is None else t + o["ttl"]
            else:
                expires_at = None if e is None else e["expiresAt"]
            live[key] = {"value": o["value"], "version": version, "expiresAt": expires_at}
            result = f"v{version}" if op == "put" else f"ok v{version}"
        out.append(result)
    return out
