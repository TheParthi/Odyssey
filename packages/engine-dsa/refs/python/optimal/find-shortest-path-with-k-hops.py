import heapq
from typing import List


def solve(n: int, edges: List[List[int]], s: int, d: int, k: int) -> int:
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
        adj[v].append((u, w))
    INF = float('inf')
    dist = [[INF] * (k + 1) for _ in range(n)]
    dist[s][0] = 0
    pq = [(0, s, 0)]
    while pq:
        cost, node, hops = heapq.heappop(pq)
        if node == d:
            return cost
        if cost > dist[node][hops]:
            continue
        for nx, w in adj[node]:
            if cost + w < dist[nx][hops]:
                dist[nx][hops] = cost + w
                heapq.heappush(pq, (cost + w, nx, hops))
            if hops < k and cost < dist[nx][hops + 1]:
                dist[nx][hops + 1] = cost
                heapq.heappush(pq, (cost, nx, hops + 1))
    return -1
