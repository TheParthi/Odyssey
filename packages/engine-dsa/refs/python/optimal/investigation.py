import heapq
from typing import List


def solve(n: int, flights: List[List[int]]) -> List[int]:
    MOD = 1000000007
    adj = [[] for _ in range(n + 1)]
    for a, b, price in flights:
        adj[a].append((b, price))
    INF = float('inf')
    dist = [INF] * (n + 1)
    ways = [0] * (n + 1)
    fewest = [0] * (n + 1)
    most = [0] * (n + 1)
    dist[1] = 0
    ways[1] = 1
    heap = [(0, 1)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                ways[v] = ways[u]
                fewest[v] = fewest[u] + 1
                most[v] = most[u] + 1
                heapq.heappush(heap, (nd, v))
            elif nd == dist[v]:
                ways[v] = (ways[v] + ways[u]) % MOD
                fewest[v] = min(fewest[v], fewest[u] + 1)
                most[v] = max(most[v], most[u] + 1)
    return [dist[n], ways[n], fewest[n], most[n]]
