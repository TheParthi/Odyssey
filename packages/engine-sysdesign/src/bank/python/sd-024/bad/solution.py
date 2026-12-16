# Planted bug: the request method is not upper-cased, so lower-case methods never match.
"""sd-024 Gateway routes: match templates by segment, 405 with Allow for a wrong method, most literal segments wins."""
from urllib.parse import unquote


def segments(p):
    return [s for s in p.split("?")[0].split("/") if s != ""]


def match(template, path):
    t, p = segments(template), segments(path)
    if len(t) != len(p):
        return None
    params, literals = {}, 0
    for ts, ps in zip(t, p):
        if ts.startswith("{") and ts.endswith("}") and len(ts) >= 2:
            params[ts[1:-1]] = unquote(ps, errors="strict")
        elif ts == ps:
            literals += 1
        else:
            return None
    return params, literals


def solve(input):
    method = input["request"]["method"]
    shapes = []
    for r in input["routes"]:
        m = match(r["template"], input["request"]["path"])
        if m is not None:
            shapes.append((r, m))
    if not shapes:
        return {"status": 404}
    same = [x for x in shapes if x[0]["method"].upper() == method]
    if not same:
        return {"status": 405, "allow": sorted({x[0]["method"].upper() for x in shapes})}
    same.sort(key=lambda x: -x[1][1])
    best = same[0]
    if len(same) > 1 and same[1][1][1] == best[1][1]:
        raise ValueError(f"Ambiguous routes: {best[0]['template']} and {same[1][0]['template']}")
    return {"status": 200, "template": best[0]["template"], "params": best[1][0]}
