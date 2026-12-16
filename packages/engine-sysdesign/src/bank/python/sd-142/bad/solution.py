# Planted bug: calls within the same service are counted as edges too.
"""sd-142 Service dependency map from spans: count caller→callee calls and errors across service boundaries; spans with a missing parent are orphans."""


def solve(input):
    by_id = {}
    for s in input["spans"]:
        if s["id"] in by_id:
            raise ValueError(f"Duplicate span id {s['id']}")
        by_id[s["id"]] = s
    edges = {}
    orphans = 0
    for s in input["spans"]:
        if s["parent"] is None:
            continue
        p = by_id.get(s["parent"])
        if p is None:
            orphans += 1
            continue
        calls, errors = edges.get(f"{p['service']}->{s['service']}", (0, 0))
        edges[f"{p['service']}->{s['service']}"] = (calls + 1, errors + (1 if s.get("error") is True else 0))
    return {"edges": [f"{k} calls={edges[k][0]} errors={edges[k][1]}" for k in sorted(edges)], "orphans": orphans}
