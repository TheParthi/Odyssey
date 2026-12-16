# Planted bug: a later field resolved as often as the heaviest one replaces it (>= instead of >), so ties go to the last path.
"""sd-026 GraphQL cost: each field costs how many times it resolves; lists multiply their children by `first`."""


def solve(input):
    if not input["maxCost"] > 0:
        raise ValueError("maxCost must be positive")
    state = {"cost": 0, "path": "", "heaviest": -1}

    def visit(nodes, multiplier, prefix, depth):
        if depth > 20:
            raise ValueError("Query nested deeper than 20 levels")
        for n in nodes:
            first = n.get("first")
            if first is not None and (first != int(first) or first < 0):
                raise ValueError(f"{n['field']}: first must be a whole number ≥ 0")
            path = n["field"] if prefix == "" else f"{prefix}.{n['field']}"
            state["cost"] += multiplier
            if multiplier >= state["heaviest"]:
                state["heaviest"], state["path"] = multiplier, path
            if n.get("children") is not None:
                visit(n["children"], multiplier * (1 if first is None else first), path, depth + 1)

    visit(input["query"], 1, "", 0)
    cost = state["cost"]
    return {"cost": cost, "allowed": cost <= input["maxCost"], "heaviestPath": state["path"]}
