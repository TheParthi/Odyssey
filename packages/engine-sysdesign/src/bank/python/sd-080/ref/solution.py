"""sd-080 G-counter merge: take the per-replica maximum; the value is the sum."""


def solve(input):
    a, b = input["a"], input["b"]
    for side, s in (("a", a), ("b", b)):
        for k, v in s.items():
            if isinstance(v, bool) or v != int(v) or v < 0:
                raise ValueError(f"{side}.{k}: counts must be non-negative whole numbers")
    merged = {}
    for k in sorted(set(a) | set(b)):
        merged[k] = max(a.get(k, 0), b.get(k, 0))
    return {"merged": merged, "value": sum(merged.values())}
