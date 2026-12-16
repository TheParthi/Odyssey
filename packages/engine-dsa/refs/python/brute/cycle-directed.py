from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> bool:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    for s in range(n):
        seen = [False] * n
        stack = list(adj[s])
        while stack:
            u = stack.pop()
            if u == s:
                return True
            if seen[u]:
                continue
            seen[u] = True
            stack.extend(adj[u])
    return False
