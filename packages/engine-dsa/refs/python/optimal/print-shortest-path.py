from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n + 1)]
    for a, b, w in edges:
        adj[a].append((b, w))
        adj[b].append((a, w))
    INF = float('inf')
    dist = [INF] * (n + 1)
    parent = [0] * (n + 1)
    done = [False] * (n + 1)
    dist[1] = 0
    for _ in range(n):
        u = 0
        for x in range(1, n + 1):
            if not done[x] and dist[x] < INF and (u == 0 or dist[x] < dist[u]):
                u = x
        if u == 0:
            break
        done[u] = True
        for v, w in adj[u]:
            d = dist[u] + w
            if d < dist[v] or (d == dist[v] and u < parent[v]):
                dist[v] = d
                parent[v] = u
    if dist[n] == INF:
        return [-1]
    path = [n]
    while path[-1] != 1:
        path.append(parent[path[-1]])
    return [dist[n]] + path[::-1]
