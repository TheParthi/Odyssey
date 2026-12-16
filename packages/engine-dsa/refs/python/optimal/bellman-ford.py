from typing import Any, List, Optional

def solve(V: int, edges: List[List[int]], S: int) -> List[int]:
    INF = 10 ** 9
    dist = [INF] * V
    dist[S] = 0
    for _ in range(1, V):
        for u, v, w in edges:
            if dist[u] != INF and dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    for u, v, w in edges:
        if dist[u] != INF and dist[u] + w < dist[v]:
            return [-1]
    return dist
