from typing import List


def solve(n: int, source: int, edges: List[List[int]]) -> List[float]:
    dist = [float("inf")] * n
    dist[source] = 0
    for _ in range(1, n):
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
            if dist[v] + w < dist[u]:
                dist[u] = dist[v] + w
    return dist
