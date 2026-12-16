# Planted bug: a field present with a null value is counted as missing.
"""sd-139 Log schema drift: compare records against a baseline schema for added fields, missing fields and type changes."""

TYPES = ("string", "number", "boolean", "object", "array", "null")


def _type_of(v):
    if v is None:
        return "null"
    if isinstance(v, list):
        return "array"
    if isinstance(v, str):
        return "string"
    if isinstance(v, bool):
        return "boolean"
    if isinstance(v, (int, float)):
        return "number"
    return "object"


def solve(input):
    baseline = input["baseline"]
    for f, t in baseline.items():
        if t not in TYPES:
            raise ValueError(f"{f}: unknown type {t}")
    added = set()
    missing_count = {}
    seen = {}
    for r in input["records"]:
        for f in baseline:
            if r.get(f) is None:
                missing_count[f] = missing_count.get(f, 0) + 1
        for f, v in r.items():
            if f not in baseline:
                added.add(f)
                continue
            seen.setdefault(f, set()).add(_type_of(v))
    missing = [{"field": f, "records": missing_count[f]} for f in sorted(missing_count)]
    changed = sorted(f for f, t in baseline.items() if any(s != t for s in seen.get(f, ())))
    type_changed = [{"field": f, "expected": baseline[f], "seen": sorted(seen[f])} for f in changed]
    return {"added": sorted(added), "missing": missing, "typeChanged": type_changed}
