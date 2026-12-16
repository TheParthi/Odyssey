# Planted bug: the majority side is led by its lowest id instead of its highest.
"""sd-083 Majority side after a partition: connected components, the side with a strict majority, its highest id leads."""
from collections import deque


def solve(input):
    nodes = sorted(input["nodes"])
    if len(set(nodes)) != len(nodes):
        raise ValueError("Node ids must be unique")
    adj = {n: [] for n in nodes}
    for a, b in input["links"]:
        if a not in adj or b not in adj:
            raise ValueError(f"Link {a}–{b} names an unknown node")
        adj[a].append(b)
        adj[b].append(a)
    seen = set()
    components = []
    for s in nodes:
        if s in seen:
            continue
        comp = []
        queue = deque([s])
        seen.add(s)
        while queue:
            x = queue.popleft()
            comp.append(x)
            for y in adj[x]:
                if y not in seen:
                    seen.add(y)
                    queue.append(y)
        comp.sort()
        components.append(comp)
    majority = next((c for c in components if len(c) * 2 > len(nodes)), None)
    leader = majority[0] if majority is not None else None
    return {"components": components, "majority": majority, "leader": leader}
