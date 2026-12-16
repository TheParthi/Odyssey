"""sd-133 Correlation-id audit: every downstream hop must carry the entry hop's id; report hops that lost it or minted a new one."""


def solve(input):
    hops = input["hops"]
    roots = [h for h in hops if h["from"] is None]
    if len(roots) != 1:
        raise ValueError(f"Exactly one entry hop (from = null) is needed; found {len(roots)}")
    root_id = roots[0]["id"]
    if root_id is None or root_id == "":
        raise ValueError("The entry hop must carry a correlation id")
    missing, mismatched = [], []
    for i, h in enumerate(hops):
        if h["from"] is not None and (h["from"] < 0 or h["from"] >= i):
            raise ValueError(f"{h['service']}: caller index must point to an earlier hop")
        if h["from"] is None:
            continue
        if h["id"] is None or h["id"] == "":
            missing.append(h["service"])
        elif h["id"] != root_id:
            mismatched.append(h["service"])
    return {"rootId": root_id, "missing": missing, "mismatched": mismatched, "ok": not missing and not mismatched}
