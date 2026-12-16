# Planted bug: replicas holding the newest version are also sent for read repair.
"""sd-084 Quorum read: newest of the first R responses wins; older ones among them need read repair."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    for k in ("n", "w", "r"):
        if not _is_whole(input[k]) or input[k] < 1:
            raise ValueError(f"{k} must be a whole number ≥ 1")
    n, w, r = int(input["n"]), int(input["w"]), int(input["r"])
    if w > n or r > n:
        raise ValueError("w and r cannot exceed n")
    overlap = r + w > n
    responses = input["responses"]
    if len(responses) < r:
        return {"ok": False, "value": None, "version": None, "repair": [], "overlapGuaranteed": overlap}
    used = responses[:r]
    best = used[0]
    for x in used:
        if x["version"] > best["version"]:
            best = x
    repair = [x["replica"] for x in used if x["version"] <= best["version"]]
    return {"ok": True, "value": best["value"], "version": best["version"], "repair": repair, "overlapGuaranteed": overlap}
