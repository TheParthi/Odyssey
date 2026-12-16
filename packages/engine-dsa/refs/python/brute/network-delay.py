from typing import Any, List, Optional

def solve(n: int, times: List[List[int]], k: int) -> int:
    INF = float('inf')
    dist = [INF] * (n + 1)
    dist[k] = 0
    for _ in range(1, n):
        for u, v, w in times:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    most = 0
    for v in range(1, n + 1):
        most = max(most, dist[v])
    return -1 if most == INF else most
