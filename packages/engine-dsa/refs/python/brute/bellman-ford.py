from typing import Any, List, Optional

def solve(V: int, edges: List[List[int]], S: int) -> List[int]:
    adj = [[] for _ in range(V)]
    for u, v, w in edges:
        adj[u].append((v, w))
    dist = [1000000000] * V
    cost_at = [None] * V
    negative = False

    def walk(node, cost):
        nonlocal negative
        dist[node] = min(dist[node], cost)
        cost_at[node] = cost
        for nxt, w in adj[node]:
            if cost_at[nxt] is not None:
                if cost + w - cost_at[nxt] < 0:
                    negative = True
            else:
                walk(nxt, cost + w)
        cost_at[node] = None

    walk(S, 0)
    return [-1] if negative else dist
