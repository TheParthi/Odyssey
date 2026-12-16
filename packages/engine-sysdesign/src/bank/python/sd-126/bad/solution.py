# Planted bug: conflicts are checked against the partitions the writer writes, not the ones it read.
"""sd-126 Lakehouse optimistic commits: a writer conflicts if any commit after its read version touched a partition it read."""


def solve(input):
    log = []
    out = []
    for a in input["attempts"]:
        current = len(log)
        if a["readVersion"] < 0 or a["readVersion"] > current:
            raise ValueError(f"{a['writer']} read version {a['readVersion']} which does not exist")
        conflict = next((v for v in range(int(a["readVersion"]) + 1, current + 1) if any(p in a["writes"] for p in log[v - 1])), None)
        if conflict is not None:
            out.append(f"conflict with {conflict}")
            continue
        log.append(a["writes"])
        out.append(f"committed {len(log)}")
    return out
