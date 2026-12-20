# Planted bug: fire-and-forget children (ending after their parent) are followed too.
"""sd-145 Trace critical path: from the root, repeatedly follow the awaited child that finished last (ties: longer, then by name)."""


def solve(input):
    spans = input["spans"]
    roots = [s for s in spans if s["parent"] is None]
    if len(roots) != 1:
        raise ValueError("A trace needs exactly one root span")
    by_id = {s["id"]: s for s in spans}
    for s in spans:
        seen = set()
        x = s
        while x is not None and x["parent"] is not None:
            if x["id"] in seen:
                raise ValueError("Cycle in span parents")
            seen.add(x["id"])
            x = by_id.get(x["parent"])
    children = {}
    for s in spans:
        if s["parent"] is not None:
            children.setdefault(s["parent"], []).append(s)
    path = []
    visited = set()
    cur = roots[0]
    while cur is not None:
        if cur["id"] in visited:
            raise ValueError("Cycle in span parents")
        visited.add(cur["id"])
        path.append(cur["name"])
        waited = [c for c in children.get(cur["id"], [])]
        waited.sort(key=lambda c: (-c["end"], -(c["end"] - c["start"]), c["name"]))
        cur = waited[0] if waited else None
    return path
