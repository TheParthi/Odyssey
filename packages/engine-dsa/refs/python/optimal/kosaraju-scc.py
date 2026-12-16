import sys
from typing import Any, List, Optional

sys.setrecursionlimit(20000)

def solve(n: int, edges: List[List[int]]) -> int:
    adj = [[] for _ in range(n)]
    radj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        radj[v].append(u)
    seen = [False] * n
    order = []

    def dfs1(u):
        seen[u] = True
        for v in adj[u]:
            if not seen[v]:
                dfs1(v)
        order.append(u)

    for u in range(n):
        if not seen[u]:
            dfs1(u)
    seen = [False] * n

    def dfs2(u):
        seen[u] = True
        for v in radj[u]:
            if not seen[v]:
                dfs2(v)

    count = 0
    while order:
        u = order.pop()
        if seen[u]:
            continue
        count += 1
        dfs2(u)
    return count
