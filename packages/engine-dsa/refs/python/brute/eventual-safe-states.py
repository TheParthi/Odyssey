from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)

    def reach(s):
        seen = [False] * n
        stack = list(adj[s])
        while stack:
            u = stack.pop()
            if seen[u]:
                continue
            seen[u] = True
            stack.extend(adj[u])
        return seen

    R = [reach(w) for w in range(n)]
    out = []
    for u in range(n):
        safe = True
        for w in range(n):
            if R[u][w] and R[w][w]:
                safe = False
        if safe:
            out.append(u)
    return out
