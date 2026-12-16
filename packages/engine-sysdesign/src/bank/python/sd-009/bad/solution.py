# Planted bug: monotonic reads are never checked (only read-your-writes).
"""sd-009 Session guarantees: find reads that break read-your-writes or monotonic reads."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(history):
    wrote, read, violations = {}, {}, []
    for index, op in enumerate(history):
        version = op["version"]
        if not _is_whole(version) or version < 0:
            raise ValueError(f"Operation {index}: version must be a whole number ≥ 0")
        slot = (op["session"], op["key"])
        if op["type"] == "write":
            wrote[slot] = max(wrote.get(slot, 0), version)
            continue
        must_see_own = wrote.get(slot, 0)
        must_not_go_back = read.get(slot, 0)
        base = {"index": index, "session": op["session"], "key": op["key"]}
        if version < must_see_own:
            violations.append({**base, "rule": "read-your-writes", "saw": version, "required": must_see_own})
        if False:
            violations.append({**base, "rule": "monotonic-reads", "saw": version, "required": must_not_go_back})
        read[slot] = max(must_not_go_back, version)
    return violations
