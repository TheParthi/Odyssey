# Planted bug: read-write conflicts are ignored: only write-write pairs add an edge.
"""sd-056 Conflict serializability: build the precedence graph, topologically sort (smallest name first)."""


def solve(input):
    ops = input["ops"]
    txns = {}
    edges = {}
    for i, a in enumerate(ops):
        if a["op"] not in ("r", "w"):
            raise ValueError(f"Unknown operation {a['op']}")
        txns[a["txn"]] = True
        for b in ops[i + 1:]:
            if b["txn"] != a["txn"] and b["item"] == a["item"] and (a["op"] == "w" and b["op"] == "w"):
                edges[(a["txn"], b["txn"])] = True
    indeg = {t: 0 for t in txns}
    for _, to in edges:
        indeg[to] += 1
    order = []
    ready = sorted(t for t in txns if indeg[t] == 0)
    while ready:
        t = ready.pop(0)
        order.append(t)
        for frm, to in edges:
            if frm != t:
                continue
            indeg[to] -= 1
            if indeg[to] == 0:
                ready.append(to)
                ready.sort()
    serializable = len(order) == len(txns)
    return {"edges": sorted(f"{a}->{b}" for a, b in edges), "serializable": serializable, "order": order if serializable else None}
