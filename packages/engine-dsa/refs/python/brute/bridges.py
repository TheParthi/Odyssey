from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[List[int]]:
    adj = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))
        adj[v].append((u, i))
    bridges = []
    for k, (a, b) in enumerate(edges):
        seen = [False] * n
        seen[a] = True
        stack = [a]
        while stack:
            u = stack.pop()
            for v, i in adj[u]:
                if i == k or seen[v]:
                    continue
                seen[v] = True
                stack.append(v)
        if not seen[b]:
            bridges.append([a, b] if a < b else [b, a])
    bridges.sort()
    return bridges
