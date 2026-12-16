from typing import Any, List, Optional
from collections import deque
import heapq

def solve(n: int, edges: List[List[int]]) -> int:
    MOD = 1000000007
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    parent = [-1] * n
    order = [0]
    i = 0
    while i < len(order):
        node = order[i]
        for nxt in adj[node]:
            if nxt != parent[node] and nxt != 0:
                parent[nxt] = node
                order.append(nxt)
        i += 1
    white = [1] * n
    black = [1] * n
    for node in reversed(order):
        p = parent[node]
        if p >= 0:
            white[p] = white[p] * ((white[node] + black[node]) % MOD) % MOD
            black[p] = black[p] * white[node] % MOD
    return (white[0] + black[0]) % MOD
