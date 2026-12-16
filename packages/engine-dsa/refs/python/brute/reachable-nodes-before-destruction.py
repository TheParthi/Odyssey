from typing import Any, List, Optional


def solve(n: int, edges: List[Edge], destroy: List[int]) -> List[int]:
    INF = float('inf')
    dist = [INF] * n
    dist[0] = 0
    for _ in range(1, n):
        for e in edges:
            u, v, w = e.u, e.v, e.w
            if dist[u] + w < dist[v] and dist[u] + w < destroy[v]:
                dist[v] = dist[u] + w
            if dist[v] + w < dist[u] and dist[v] + w < destroy[u]:
                dist[u] = dist[v] + w
    return [1 if d < INF else 0 for d in dist]
