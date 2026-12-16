import sys
from typing import Any, List, Optional

sys.setrecursionlimit(20000)

def solve(n: int, edges: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    tin = [-1] * n
    low = [0] * n
    cut = [False] * n
    timer = 0

    def dfs(u, parent):
        nonlocal timer
        tin[u] = low[u] = timer
        timer += 1
        children = 0
        for v in adj[u]:
            if v == parent:
                continue
            if tin[v] == -1:
                dfs(v, u)
                low[u] = min(low[u], low[v])
                if low[v] >= tin[u] and parent != -1:
                    cut[u] = True
                children += 1
            else:
                low[u] = min(low[u], tin[v])
        if parent == -1 and children > 1:
            cut[u] = True

    for s in range(n):
        if tin[s] == -1:
            dfs(s, -1)
    points = [u for u in range(n) if cut[u]]
    return points if points else [-1]
