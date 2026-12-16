from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[int]:
    INF = float('inf')
    dist = [INF] * n
    dist[0] = 0
    for _ in range(1, n):
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    return [-1 if d == INF else d for d in dist]
