# Planted bug: an event with the same version as the cache is applied again (< instead of <=).
"""sd-044 Versioned invalidation: apply an event only when newer than the cached version; invalidation leaves a tombstone."""


def solve(input):
    cache = {}
    applied = []
    for i, e in enumerate(input):
        v = e["version"]
        if isinstance(v, bool) or v != int(v) or v < 0:
            raise ValueError(f"Event {i}: version must be a whole number ≥ 0")
        current = cache.get(e["key"])
        if current is not None and v < current["version"]:
            applied.append(False)
            continue
        cache[e["key"]] = {"value": e["value"] if e["type"] == "set" else None, "version": v}
        applied.append(True)
    return {"applied": applied, "cache": cache}
