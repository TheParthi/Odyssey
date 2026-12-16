from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]], queries: List[List[int]]) -> List[int]:
    inf = float('inf')
    out = []
    for a, b in queries:
        dist = [inf] * (n + 1)
        dist[a] = 0
        for _ in range(1, n):
            for u, v, w in edges:
                if dist[u] + w < dist[v]:
                    dist[v] = dist[u] + w
                if dist[v] + w < dist[u]:
                    dist[u] = dist[v] + w
        out.append(-1 if dist[b] == inf else dist[b])
    return out
