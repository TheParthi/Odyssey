# Planted bug: undo runs oldest first instead of newest first.
"""sd-051 WAL recovery: committed transactions are winners; still-active ones are losers, undone newest first."""
import math


def solve(input):
    state, updates = {}, {}
    last = -math.inf
    for r in input["log"]:
        if r["lsn"] <= last:
            raise ValueError("LSNs must increase")
        last = r["lsn"]
        txn, kind = r["txn"], r["type"]
        if kind == "begin":
            state[txn] = "active"
            continue
        if state.get(txn) != "active":
            raise ValueError(f"{txn}: {kind} at LSN {r['lsn']} without an active transaction")
        if kind == "update":
            updates.setdefault(txn, []).append(r["lsn"])
        else:
            state[txn] = "committed" if kind == "commit" else "aborted"
    winners = sorted(t for t, s in state.items() if s == "committed")
    losers = sorted(t for t, s in state.items() if s == "active")
    undo = sorted((lsn for t in losers for lsn in updates.get(t, [])))
    return {"winners": winners, "losers": losers, "undo": undo}
