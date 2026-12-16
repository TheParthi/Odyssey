from typing import Any, List, Optional

def solve(n: int, roads: List[List[int]]) -> int:
    adj = [[] for _ in range(n)]
    for u, v, t in roads:
        adj[u].append((v, t))
        adj[v].append((u, t))
    INF = float('inf')
    dist = [INF] * n
    ways = [0] * n
    done = [False] * n
    dist[0] = 0
    ways[0] = 1
    for _ in range(n):
        u = -1
        for x in range(n):
            if not done[x] and dist[x] < INF and (u == -1 or dist[x] < dist[u]):
                u = x
        if u == -1:
            break
        done[u] = True
        for v, t in adj[u]:
            if dist[u] + t < dist[v]:
                dist[v] = dist[u] + t
                ways[v] = ways[u]
            elif dist[u] + t == dist[v]:
                ways[v] = (ways[v] + ways[u]) % 1000000007
    return ways[n - 1]
