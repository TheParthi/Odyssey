from typing import Any, List, Optional

def solve(n: int, m: int, edges: List[List[int]]) -> bool:
    adj: List[List[int]] = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    color = [-1] * n

    def paint(v: int) -> bool:
        if v == n:
            return True
        for c in range(m):
            if any(color[w] == c for w in adj[v]):
                continue
            color[v] = c
            if paint(v + 1):
                return True
            color[v] = -1
        return False

    return paint(0)
