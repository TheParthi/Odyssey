from typing import Any, List, Optional

def solve(adj: List[List[int]]) -> int:
    n = len(adj)
    seen = [False] * n
    provinces = 0
    for s in range(n):
        if seen[s]:
            continue
        provinces += 1
        seen[s] = True
        stack = [s]
        while stack:
            u = stack.pop()
            for v in range(n):
                if adj[u][v] == 1 and not seen[v]:
                    seen[v] = True
                    stack.append(v)
    return provinces
