from typing import List


def solve(n: int, tunnels: List[List[int]]) -> int:
    dist = [None] * (n + 1)
    dist[1] = 0
    for _ in range(1, n):
        for u, v, w in tunnels:
            if dist[u] is not None and (dist[v] is None or dist[u] + w > dist[v]):
                dist[v] = dist[u] + w
    to_end = [False] * (n + 1)
    to_end[n] = True
    for _ in range(1, n):
        for u, v, _w in tunnels:
            if to_end[v]:
                to_end[u] = True
    for u, v, w in tunnels:
        if dist[u] is not None and dist[u] + w > (dist[v] or 0) and to_end[v]:
            return -1
    return dist[n]
