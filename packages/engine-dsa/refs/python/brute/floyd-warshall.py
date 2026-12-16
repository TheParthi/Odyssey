from typing import Any, List, Optional

def solve(matrix: List[List[int]]) -> List[List[int]]:
    n = len(matrix)
    edges = [(u, v, matrix[u][v]) for u in range(n) for v in range(n) if u != v and matrix[u][v] != -1]
    INF = float('inf')
    out = []
    for s in range(n):
        dist = [INF] * n
        dist[s] = 0
        for _ in range(1, n):
            for u, v, w in edges:
                if dist[u] + w < dist[v]:
                    dist[v] = dist[u] + w
        out.append([-1 if x == INF else x for x in dist])
    return out
