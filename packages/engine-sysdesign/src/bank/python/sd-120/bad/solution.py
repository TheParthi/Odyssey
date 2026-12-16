# Planted bug: the event at exactly the applied LSN is re-applied instead of skipped (< instead of <=).
"""sd-120 CDC into a materialized view: apply change events in LSN order, skipping those already reflected (idempotent replay)."""
import math


def solve(input):
    view = {k: v for k, v in input["view"]}
    applied = input["appliedLsn"]
    skipped = 0
    prev = -math.inf
    for e in input["events"]:
        if e["lsn"] <= prev:
            raise ValueError("Events must arrive in increasing LSN order")
        prev = e["lsn"]
        if e["lsn"] < applied:
            skipped += 1
            continue
        if e["op"] == "delete":
            view.pop(e["key"], None)
        else:
            view[e["key"]] = e.get("value") if e.get("value") is not None else 0
        applied = e["lsn"]
    return {"view": [[k, view[k]] for k in sorted(view)], "appliedLsn": applied, "skipped": skipped}
