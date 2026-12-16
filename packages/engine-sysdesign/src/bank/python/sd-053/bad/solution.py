# Planted bug: transactions still active at snapshot time are treated as committed when their status says committed.
"""sd-053 MVCC visibility: a version is visible when its creator is seen committed (or is me) and its deleter is not."""


def solve(input):
    snapshot, status, me = input["snapshot"], input["status"], input["me"]
    active = set(snapshot["active"])

    def seen_committed(x):
        key = str(int(x)) if x == int(x) else str(x)
        s = status.get(key)
        if s is None:
            raise ValueError(f"Unknown transaction {key}")
        return s == "committed" and x < snapshot["xmax"]

    out = []
    for v in input["versions"]:
        created = v["xmin"] == me or seen_committed(v["xmin"])
        deleted = v.get("xmax") is not None and (v["xmax"] == me or seen_committed(v["xmax"]))
        if created and not deleted:
            out.append(v["id"])
    return out
