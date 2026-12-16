import sys
from typing import Any, List, Optional

sys.setrecursionlimit(10000)

def solve(n: int, edges: List[List[int]]) -> bool:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    done = [False] * n
    on_path = [False] * n

    def dfs(u):
        done[u] = True
        on_path[u] = True
        for v in adj[u]:
            if on_path[v]:
                return True
            if not done[v] and dfs(v):
                return True
        on_path[u] = False
        return False

    return any(not done[s] and dfs(s) for s in range(n))
