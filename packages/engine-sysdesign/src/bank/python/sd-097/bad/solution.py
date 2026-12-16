# Planted bug: a transaction with missing outcomes is classified by the outcomes it has.
"""sd-097 Transaction audit: classify each transaction as committed, aborted, mixed (atomicity broken) or incomplete."""


def solve(input):
    outcomes = {t["id"]: {} for t in input["txns"]}
    for r in input["records"]:
        m = outcomes.get(r["txn"])
        if m is None:
            raise ValueError(f"Record for unknown transaction {r['txn']}")
        prev = m.get(r["participant"])
        if prev is not None and prev != r["outcome"]:
            raise ValueError(f"Conflicting records for {r['txn']}/{r['participant']}")
        m[r["participant"]] = r["outcome"]
    out = {"committed": [], "aborted": [], "mixed": [], "incomplete": []}
    for t in sorted(input["txns"], key=lambda t: t["id"]):
        m = outcomes[t["id"]]
        seen = {m[p] for p in t["participants"] if p in m}
        missing = [p for p in t["participants"] if p not in m]
        if len(seen) > 1:
            cls = "mixed"
        else:
            cls = "committed" if "commit" in seen else "aborted"
        out[cls].append(t["id"])
    return out
