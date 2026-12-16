# Planted bug: children are visited even when their bounding box misses the query.
"""sd-108 R-tree range query: descend only into children whose bounding box overlaps the query."""


def _valid(b):
    return b["minX"] <= b["maxX"] and b["minY"] <= b["maxY"]


def solve(input):
    q = input["query"]
    if not _valid(q):
        raise ValueError("A box needs min ≤ max on both axes")

    def hits(b):
        return b["minX"] <= q["maxX"] and q["minX"] <= b["maxX"] and b["minY"] <= q["maxY"] and q["minY"] <= b["maxY"]

    matches = []
    visited = []

    def visit(n):
        visited.append(n["name"])
        for e in n.get("entries") or []:
            if hits(e["box"]):
                matches.append(e["id"])
        for c in n.get("children") or []:
            if not _valid(c["mbr"]):
                raise ValueError(f"Node {c['name']} has an invalid box")
            visit(c)

    visit(input["root"])
    return {"matches": sorted(matches), "visited": visited}
