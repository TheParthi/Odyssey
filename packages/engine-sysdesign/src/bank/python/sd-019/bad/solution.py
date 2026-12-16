# Planted bug: weights are ignored: the raw active count is compared.
"""sd-019 Weighted least requests: each start goes to the lowest active/weight (first wins ties)."""


def solve(input):
    backends = input["backends"]
    if not backends:
        raise ValueError("Give at least one backend")
    for b in backends:
        if not b["weight"] > 0:
            raise ValueError(f"{b['name']}: weight must be positive")
    active = {b["name"]: 0 for b in backends}
    where = {}
    out = []
    for op in input["ops"]:
        rid = op["id"]
        if op["op"] == "end":
            if rid not in where:
                raise ValueError(f"{rid} ended but is not running")
            active[where.pop(rid)] -= 1
            continue
        if rid in where:
            raise ValueError(f"{rid} is already running")
        best = backends[0]
        for b in backends:
            if active[b["name"]] < active[best["name"]]:
                best = b
        active[best["name"]] += 1
        where[rid] = best["name"]
        out.append({"id": rid, "backend": best["name"]})
    return out
