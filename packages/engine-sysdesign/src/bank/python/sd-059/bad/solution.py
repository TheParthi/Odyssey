# Planted bug: a missing column is skipped instead of ending the usable prefix.
"""sd-059 Composite index prefix: equality columns extend the usable prefix; a gap or a range ends it."""


def solve(input):
    cols, predicates = input["indexColumns"], input["predicates"]
    if len(set(cols)) != len(cols):
        raise ValueError("An index cannot list a column twice")
    usable = []
    for col in cols:
        p = predicates.get(col)
        if p is None:
            continue
        usable.append(col)
        if p == "range":
            break
    used = set(usable)
    return {"usable": usable, "filteredAfter": sorted(c for c in predicates if c not in used), "indexUseful": bool(usable)}
