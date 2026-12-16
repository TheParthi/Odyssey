from typing import Any, List, Optional
from collections import deque
import heapq

def solve(edges: List[List[int]], queries: List[List[int]]) -> List[int]:
    n = len(edges) + 1
    adj = [[] for _ in range(n + 1)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    parent = [0] * (n + 1)
    order = [1]
    k = 0
    while k < len(order):
        u = order[k]
        for c in adj[u]:
            if c != parent[u]:
                parent[c] = u
                order.append(c)
        k += 1
    cnt = [0] * (n + 1)
    for k in range(len(order) - 1, 0, -1):
        v = order[k]
        if cnt[v] == 0:
            cnt[v] = 1
        cnt[parent[v]] += cnt[v]
    return [cnt[x] * cnt[y] for x, y in queries]
