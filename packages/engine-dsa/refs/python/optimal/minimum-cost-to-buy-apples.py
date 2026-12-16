import heapq
from typing import List


def solve(n: int, roads: List[List[int]], appleCost: List[int], k: int) -> List[int]:
    adj = [[] for _ in range(n)]
    for a, b, c in roads:
        adj[a].append((b, c))
        adj[b].append((a, c))
    best = list(appleCost)
    pq = [(best[i], i) for i in range(n)]
    heapq.heapify(pq)
    while pq:
        d, u = heapq.heappop(pq)
        if d > best[u]:
            continue
        for v, c in adj[u]:
            nd = d + (k + 1) * c
            if nd < best[v]:
                best[v] = nd
                heapq.heappush(pq, (nd, v))
    return best
