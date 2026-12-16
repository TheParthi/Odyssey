from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[int]:
    INF = float('inf')
    dist = [INF] * n
    dist[0] = 0
    for _ in range(1, n):
        for u, v in edges:
            if dist[u] + 1 < dist[v]:
                dist[v] = dist[u] + 1
            if dist[v] + 1 < dist[u]:
                dist[u] = dist[v] + 1
    return [-1 if d == INF else d for d in dist]
