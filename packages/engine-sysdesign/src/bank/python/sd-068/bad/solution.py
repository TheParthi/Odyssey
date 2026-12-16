# Planted bug: ORDER BY is matched against the index from its first column, not after the equality prefix.
"""sd-068 Composite index plan: seek prefix, residual filters, covering, and whether ORDER BY needs a sort."""


def solve(input):
    index, where, order_by = input["index"], input["where"], input["orderBy"]
    if not index:
        raise ValueError("Index needs at least one column")
    pred = {w["col"]: w["op"] for w in where}
    used = []
    equalities = 0
    for col in index:
        op = pred.get(col)
        if op is None:
            break
        used.append(col)
        if op == "range":
            break
        equalities += 1
    residual = [w["col"] for w in where if w["col"] not in used]
    needed = set(input["select"]) | {w["col"] for w in where} | set(order_by)
    covering = all(c in index for c in needed)
    sort_avoided = not order_by or (bool(used) and all(i < len(index) and index[i] == c for i, c in enumerate(order_by)))
    return {"access": "seek" if used else "full-scan", "used": used, "residual": residual, "covering": covering, "sortAvoided": sort_avoided}
