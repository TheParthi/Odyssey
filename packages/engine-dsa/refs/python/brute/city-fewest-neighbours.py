from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]], threshold: int) -> int:
    INF = float('inf')
    best, fewest = -1, INF
    for s in range(n):
        dist = [INF] * n
        dist[s] = 0
        for _ in range(1, n):
            for u, v, w in edges:
                if dist[u] + w < dist[v]:
                    dist[v] = dist[u] + w
                if dist[v] + w < dist[u]:
                    dist[u] = dist[v] + w
        count = sum(1 for j in range(n) if j != s and dist[j] <= threshold)
        if count <= fewest:
            best = s
            fewest = count
    return best
