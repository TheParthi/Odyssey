from typing import List


def solve(n: int, source: int, edges: List[List[int]]) -> List[float]:
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
        adj[v].append((u, w))
    INF = float("inf")
    dist = [INF] * n
    done = [False] * n
    dist[source] = 0
    for _ in range(n):
        u = -1
        for x in range(n):
            if not done[x] and dist[x] < INF and (u == -1 or dist[x] < dist[u]):
                u = x
        if u == -1:
            break
        done[u] = True
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    return dist
