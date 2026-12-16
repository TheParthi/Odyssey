from typing import Any, List, Optional
from collections import deque
import heapq

def solve(n: int, edges: List[List[int]], queries: List[List[int]]) -> List[int]:
    INF = float('inf')
    d = [[INF] * (n + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        d[i][i] = 0
    for u, v, w in edges:
        if w < d[u][v]:
            d[u][v] = w
            d[v][u] = w
    for m in range(1, n + 1):
        dm = d[m]
        for i in range(1, n + 1):
            di = d[i]
            dim = di[m]
            if dim == INF:
                continue
            for j in range(1, n + 1):
                if dim + dm[j] < di[j]:
                    di[j] = dim + dm[j]
    return [-1 if d[a][b] == INF else d[a][b] for a, b in queries]
