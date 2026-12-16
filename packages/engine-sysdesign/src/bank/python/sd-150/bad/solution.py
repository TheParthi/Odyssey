# Planted bug: switching clients to a credential is not checked against what the server accepts, so the outage goes unreported.
"""sd-150 Zero-downtime credential rotation: create, accept, switch use, stop accepting the old one, then delete; flag outages."""


def solve(input):
    in_use = input["current"]
    exists = {in_use}
    accepted = {in_use}

    def outage(v):
        return f"OUTAGE: clients present {v}, server accepts [{', '.join(sorted(accepted))}]"

    log = []
    for step in input["plan"]:
        op, v = step["op"], step["v"]
        if op == "create":
            exists.add(v)
            out = "ok"
        elif v not in exists:
            out = f"rejected: {v} does not exist"
        elif op == "accept":
            accepted.add(v)
            out = "ok"
        elif op == "use":
            in_use = v
            out = "ok"
        elif op == "unaccept":
            accepted.discard(v)
            out = outage(v) if v == in_use else "ok"
        elif op == "delete":
            if v in accepted or in_use == v:
                out = f"rejected: {v} still in use"
            else:
                exists.discard(v)
                out = "ok"
        else:
            raise ValueError(f"Unknown step {op}")
        log.append(out)
    return {"log": log, "accepted": sorted(accepted), "inUse": in_use}
