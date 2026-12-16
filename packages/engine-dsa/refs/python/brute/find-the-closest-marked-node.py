from typing import List


def solve(n: int, edges: List[List[int]], s: int, marked: List[int]) -> int:
    INF = float('inf')
    dist = [INF] * n
    dist[s] = 0
    for _ in range(1, n):
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    best = min((dist[v] for v in marked), default=INF)
    return -1 if best == INF else best
