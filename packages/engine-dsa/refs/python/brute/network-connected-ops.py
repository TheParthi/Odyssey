from typing import Any, List, Optional
from collections import deque

def solve(n: int, edges: List[List[int]]) -> int:
    if len(edges) < n - 1:
        return -1
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    parts = 0
    for s in range(n):
        seen = [False] * n
        seen[s] = True
        queue = deque([s])
        smallest = True
        while queue:
            u = queue.popleft()
            if u < s:
                smallest = False
            for v in adj[u]:
                if not seen[v]:
                    seen[v] = True
                    queue.append(v)
        if smallest:
            parts += 1
    return parts - 1
