# Planted bug: every committed transaction is replayed, whatever its commit time (the target is ignored).
"""sd-057 Point-in-time recovery: replay from the base backup only transactions committed at or before the target."""
import math


def solve(input):
    prev, target, wal = input["baseLsn"], input["target"], input["wal"]
    commit_time = {}
    for r in wal:
        if r["lsn"] <= prev:
            raise ValueError("WAL records must have increasing LSNs after the base backup")
        prev = r["lsn"]
        if r["type"] == "commit":
            commit_time[r["txn"]] = r["time"]
    state = {k: v for k, v in input["base"]}
    applied = set()
    for r in wal:
        if r["type"] == "commit" or r["txn"] not in commit_time:
            continue
        if r["type"] == "set":
            state[r["key"]] = r["value"]
        else:
            state.pop(r["key"], None)
        applied.add(r["txn"])
    return {"state": [[k, state[k]] for k in sorted(state)], "applied": sorted(applied)}
