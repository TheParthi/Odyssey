import sys
from typing import Any, List, Optional

sys.setrecursionlimit(20000)

def solve(n: int, edges: List[List[int]]) -> List[List[int]]:
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))
        adj[v].append((u, i))
    tin = [-1] * n
    low = [0] * n
    out = []
    timer = 0

    def dfs(u, parent_edge):
        nonlocal timer
        tin[u] = low[u] = timer
        timer += 1
        for v, i in adj[u]:
            if i == parent_edge:
                continue
            if tin[v] == -1:
                dfs(v, i)
                low[u] = min(low[u], low[v])
                if low[v] > tin[u]:
                    out.append([min(u, v), max(u, v)])
            else:
                low[u] = min(low[u], tin[v])

    for s in range(n):
        if tin[s] == -1:
            dfs(s, -1)
    out.sort()
    return out
