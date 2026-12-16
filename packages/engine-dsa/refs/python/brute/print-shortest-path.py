from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[int]:
    INF = float('inf')
    dist = [INF] * (n + 1)
    dist[1] = 0
    for _ in range(1, n):
        for a, b, w in edges:
            if dist[a] + w < dist[b]:
                dist[b] = dist[a] + w
            if dist[b] + w < dist[a]:
                dist[a] = dist[b] + w
    if dist[n] == INF:
        return [-1]
    path = [n]
    while path[-1] != 1:
        v = path[-1]
        best = 0
        for a, b, w in edges:
            if b == v and dist[a] + w == dist[v] and (best == 0 or a < best):
                best = a
            if a == v and dist[b] + w == dist[v] and (best == 0 or b < best):
                best = b
        path.append(best)
    return [dist[n]] + path[::-1]
