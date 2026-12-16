import heapq
from typing import List


def solve(n: int, highways: List[List[int]], discounts: int) -> int:
    adj = [[] for _ in range(n)]
    for a, b, t in highways:
        adj[a].append((b, t))
        adj[b].append((a, t))
    INF = float('inf')
    dist = [[INF] * (discounts + 1) for _ in range(n)]
    dist[0][0] = 0
    pq = [(0, 0, 0)]
    while pq:
        d, city, used = heapq.heappop(pq)
        if city == n - 1:
            return d
        if d > dist[city][used]:
            continue
        for nx, t in adj[city]:
            if d + t < dist[nx][used]:
                dist[nx][used] = d + t
                heapq.heappush(pq, (d + t, nx, used))
            if used < discounts and d + t // 2 < dist[nx][used + 1]:
                dist[nx][used + 1] = d + t // 2
                heapq.heappush(pq, (d + t // 2, nx, used + 1))
    return -1
