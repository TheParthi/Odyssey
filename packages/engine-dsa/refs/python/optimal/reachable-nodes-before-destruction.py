from typing import Any, List, Optional
import heapq
def solve(n: int, edges: List[Edge], destroy: List[int]) -> List[int]:
    adj = [[] for _ in range(n)]
    for e in edges:
        adj[e.u].append((e.v, e.w))
        adj[e.v].append((e.u, e.w))
    INF = float('inf')
    dist = [INF] * n
    dist[0] = 0
    pq = [(0, 0)]
    while pq:
        d, x = heapq.heappop(pq)
        if d > dist[x]:
            continue
        for y, w in adj[x]:
            t = d + w
            if t < dist[y] and t < destroy[y]:
                dist[y] = t
                heapq.heappush(pq, (t, y))
    return [1 if a < INF else 0 for a in dist]
