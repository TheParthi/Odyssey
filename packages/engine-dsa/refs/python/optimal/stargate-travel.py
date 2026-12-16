import heapq
from typing import List


def solve(n: int, stargates: List[List[int]], time: List[List[int]]) -> int:
    adj = [[] for _ in range(n + 1)]
    for a, b, w in stargates:
        adj[a].append((b, w))
        adj[b].append((a, w))
    blocked = [set(t) for t in time]
    best = [-1] * (n + 1)
    best[1] = 0
    heap = [(0, 1)]
    while heap:
        t, u = heapq.heappop(heap)
        if t > best[u]:
            continue
        if u == n:
            return t
        leave = t
        while leave in blocked[u - 1]:
            leave += 1
        for v, w in adj[u]:
            if best[v] == -1 or leave + w < best[v]:
                best[v] = leave + w
                heapq.heappush(heap, (best[v], v))
    return -1
