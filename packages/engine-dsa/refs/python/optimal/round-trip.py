from typing import Any, List, Optional
from collections import deque
import heapq

import sys


def solve(n: int, edges: List[List[int]]) -> List[int]:
    sys.setrecursionlimit(10000)
    adj = [[] for _ in range(n + 1)]
    for k, (u, v) in enumerate(edges):
        adj[u].append((v, k))
        adj[v].append((u, k))
    tin = [0] * (n + 1)
    low = [0] * (n + 1)
    bridge = [False] * len(edges)
    timer = [0]

    def dfs(u, via):
        timer[0] += 1
        tin[u] = low[u] = timer[0]
        for w, k in adj[u]:
            if tin[w] == 0:
                dfs(w, k)
                low[u] = min(low[u], low[w])
                if low[w] > tin[u]:
                    bridge[k] = True
            elif k != via:
                low[u] = min(low[u], tin[w])

    for s in range(1, n + 1):
        if tin[s] == 0:
            dfs(s, -1)
    if False not in bridge:
        return []
    e = bridge.index(False)
    a, b = edges[e]
    dist = [-1] * (n + 1)
    dist[a] = 0
    queue = [a]
    q = 0
    while q < len(queue):
        u = queue[q]
        q += 1
        for w, k in adj[u]:
            if k != e and dist[w] == -1:
                dist[w] = dist[u] + 1
                queue.append(w)
    trip = [a, b]
    cur = b
    while cur != a:
        cur = min(w for w, k in adj[cur] if k != e and dist[w] == dist[cur] - 1)
        trip.append(cur)
    return trip
