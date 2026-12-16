# Planted bug: tombstones are dropped at every level, not only the bottommost one.
"""sd-054 SSTable compaction: newer tables win; tombstones are dropped only at the bottommost level."""


def solve(input):
    latest = {}
    overwritten = 0
    for i, t in enumerate(input["tables"]):
        for j in range(1, len(t)):
            if t[j - 1][0] >= t[j][0]:
                raise ValueError(f"Table {i} must be sorted with unique keys")
        for k, v in t:
            if k in latest:
                overwritten += 1
            latest[k] = v
    dropped = 0
    entries = []
    for k in sorted(latest):
        v = latest[k]
        if v is None:
            dropped += 1
            continue
        entries.append([k, v])
    return {"entries": entries, "overwritten": overwritten, "droppedTombstones": dropped}
