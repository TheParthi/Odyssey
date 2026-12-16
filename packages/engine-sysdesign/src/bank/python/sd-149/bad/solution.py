# Planted bug: conflicts are recorded in one direction only, so granting the second role first slips through.
"""sd-149 Separation of duty: refuse a grant that would give a user two conflicting roles."""


def solve(input):
    conflicts_of = {}
    for a, b in input["conflicts"]:
        if a == b:
            raise ValueError(f"A role cannot conflict with itself ({a})")
        conflicts_of.setdefault(a, set()).add(b)
    held = {}
    results = []
    for r in input["requests"]:
        roles = held.setdefault(r["user"], set())
        if r["action"] == "revoke":
            if r["role"] in roles:
                roles.remove(r["role"])
                res = "revoked"
            else:
                res = "noop"
        elif r["role"] in roles:
            res = "noop"
        elif roles & conflicts_of.get(r["role"], set()):
            res = "rejected"
        else:
            roles.add(r["role"])
            res = "granted"
        results.append(res)
    final = [[u, sorted(held[u])] for u in sorted(held) if held[u]]
    return {"results": results, "final": final}
