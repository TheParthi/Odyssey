# Planted bug: the cost counts only the final result size, not every intermediate result.
"""sd-069 Join order: branch and bound over left-deep orders without cross products; cost = sum of intermediate sizes."""
import math


def solve(input):
    tables, joins = input["tables"], input["joins"]
    names = sorted(tables)
    best = None

    def sel(x, y):
        for j in joins:
            if (j["a"] == x and j["b"] == y) or (j["a"] == y and j["b"] == x):
                return j["sel"]
        return None

    def walk(order, size, cost):
        nonlocal best
        if best is not None and cost >= best[1]:
            return
        if len(order) == len(names):
            best = (list(order), cost)
            return
        for t in names:
            if t in order:
                continue
            card = tables[t]
            if not order:
                walk([t], card, 0)
                continue
            preds = [s for s in (sel(o, t) for o in order) if s is not None]
            if not preds:
                continue
            rows = size * card
            for s in preds:
                rows *= s
            walk(order + [t], rows, rows)

    walk([], 0, 0)
    if best is None:
        raise ValueError("No join order exists without a cross product")
    return {"order": best[0], "cost": math.floor(best[1] + 0.5)}  # JS Math.round, not banker's rounding
