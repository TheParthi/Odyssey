# Planted bug: the services taken down are not sorted.
"""sd-008 Failure domains: which host, rack or zone takes down every replica of a service."""

ORDER = ("host", "rack", "zone")


def solve(input):
    by_name = {h["name"]: h for h in input["hosts"]}
    if len(by_name) != len(input["hosts"]):
        raise ValueError("Two hosts share a name")
    for s in input["services"]:
        if not s["hosts"]:
            raise ValueError(f"{s['name']} has no replicas")
        for h in s["hosts"]:
            if h not in by_name:
                raise ValueError(f"{s['name']} runs on unknown host {h}")
    found = []
    for kind in ORDER:
        field = "name" if kind == "host" else kind
        for domain in sorted({h[field] for h in input["hosts"]}):
            takes_down = list(s["name"] for s in input["services"] if all(by_name[h][field] == domain for h in s["hosts"]))
            if takes_down:
                found.append({"kind": kind, "domain": domain, "takesDown": takes_down})
    return found
