# Planted bug: only direct children of the compromised key are exposed, not their descendants.
"""sd-147 Key blast radius: a compromised key exposes every key it wraps (transitively) and every object those keys encrypt."""


def solve(input):
    children = {}
    known = set()
    for w in input["wraps"]:
        children.setdefault(w["parent"], []).append(w["child"])
        known.update((w["parent"], w["child"]))
    known.update(d["key"] for d in input["data"])
    compromised = input["compromised"]
    if compromised not in known:
        raise ValueError(f"Unknown key {compromised}")
    reached = {compromised}
    stack = [compromised]
    while stack:
        for c in children.get(stack.pop(), []):
            if c not in reached:
                reached.add(c)
    objects = sorted(d["object"] for d in input["data"] if d["key"] in reached)
    return {"keys": sorted(reached), "objects": objects}
