from typing import Any, List, Optional

def solve(n: int, prereq: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for a, b in prereq:
        adj[b].append(a)
        indeg[a] += 1
    ready = [u for u in range(n) if indeg[u] == 0]
    order = []
    while ready:
        u = min(ready)
        ready.remove(u)
        order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                ready.append(v)
    return order if len(order) == n else []
