# Planted bug: events at or before the checkpoint are applied again after a restart.
"""sd-065 Incremental materialized view: apply each change after the checkpoint as +/- deltas to (sum, count)."""
import math


def solve(input):
    groups = {g: [s, c] for g, s, c in input["view"]}

    def apply(row, sign):
        g = groups.get(row["region"], [0, 0])
        nxt = [g[0] + sign * row["amount"], g[1] + sign]
        if nxt[1] < 0:
            raise ValueError(f"Delete from {row['region']} would make its count negative")
        if nxt[1] == 0:
            groups.pop(row["region"], None)
        else:
            groups[row["region"]] = nxt

    checkpoint = input["checkpoint"]
    prev = -math.inf
    for e in input["events"]:
        if e["offset"] <= prev:
            raise ValueError("Change offsets must increase")
        prev = e["offset"]
        if e["op"] == "insert":
            apply(e["row"], 1)
        elif e["op"] == "delete":
            apply(e["row"], -1)
        else:
            apply(e["before"], -1)
            apply(e["after"], 1)
        checkpoint = e["offset"]
    return {"view": [[g, groups[g][0], groups[g][1]] for g in sorted(groups)], "checkpoint": checkpoint}
