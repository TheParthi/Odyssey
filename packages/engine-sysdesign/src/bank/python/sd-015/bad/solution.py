# Planted bug: prefixes match as raw strings, not whole path segments (/api matches /apix).
"""sd-015 Reverse proxy routes: the host's own routes (else '*'), longest segment-matching prefix wins."""


def prefix_matches(prefix, path):
    if prefix == "/":
        return True
    return path.startswith(prefix)


def solve(input):
    routes, request = input["routes"], input["request"]
    for r in routes:
        p = r["prefix"]
        if not p.startswith("/") or (len(p) > 1 and p.endswith("/")):
            raise ValueError(f'Bad prefix {p}: must start with / and not end with / (except "/")')
    exact = any(r["host"] == request["host"] for r in routes)
    best = None
    for i, r in enumerate(routes):
        host_ok = r["host"] == request["host"] if exact else r["host"] == "*"
        if not host_ok or not prefix_matches(r["prefix"], request["path"]):
            continue
        if best is None or len(r["prefix"]) > len(routes[best]["prefix"]):
            best = i
    return {"upstream": None if best is None else routes[best]["upstream"], "route": best}
