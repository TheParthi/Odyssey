from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> int:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    count = 0
    for s in range(n):
        seen = [False] * n
        seen[s] = True
        stack = [s]
        smallest = s
        while stack:
            u = stack.pop()
            smallest = min(smallest, u)
            for v in adj[u]:
                if not seen[v]:
                    seen[v] = True
                    stack.append(v)
        if smallest == s:
            count += 1
    return count
