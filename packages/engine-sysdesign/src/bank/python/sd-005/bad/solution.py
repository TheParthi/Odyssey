# Planted bug: a key exactly on a node is given to the next node (> instead of >=).
"""sd-005 Consistent hashing: which keys move when one node leaves the ring."""


def _owner(ring, position):
    """The first node at or clockwise after the position, wrapping past the top."""
    return next((n["name"] for n in ring if n["position"] > position), ring[0]["name"])


def _js(n):
    return str(int(n)) if isinstance(n, float) and n.is_integer() else str(n)


def solve(input):
    ring_size = input["ringSize"]
    nodes, keys, remove = input["nodes"], input["keys"], input["remove"]

    def in_range(p):
        whole = not isinstance(p, bool) and (isinstance(p, int) or (isinstance(p, float) and p.is_integer()))
        return whole and 0 <= p < ring_size

    if not all(in_range(n["position"]) for n in nodes) or not all(in_range(k["position"]) for k in keys):
        raise ValueError(f"Every position must be a whole number from 0 to {_js(ring_size - 1)}")
    if len({n["position"] for n in nodes}) != len(nodes):
        raise ValueError("Two nodes share a position")
    if not any(n["name"] == remove for n in nodes):
        raise ValueError(f"No node named {remove}")
    if len(nodes) < 2:
        raise ValueError("Removing the only node leaves no owner for any key")
    before = sorted(nodes, key=lambda n: n["position"])
    after = [n for n in before if n["name"] != remove]
    moves = []
    for k in keys:
        frm, to = _owner(before, k["position"]), _owner(after, k["position"])
        if frm != to:
            moves.append({"key": k["key"], "from": frm, "to": to})
    return sorted(moves, key=lambda m: m["key"])
