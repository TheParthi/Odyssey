from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> bool:
    m = len(edges)
    for i in range(m):
        a, b = edges[i]
        seen = [False] * n
        seen[a] = True
        stack = [a]
        while stack:
            u = stack.pop()
            for j in range(m):
                if j == i:
                    continue
                p, q = edges[j]
                v = q if p == u else (p if q == u else -1)
                if v != -1 and not seen[v]:
                    seen[v] = True
                    stack.append(v)
        if seen[b]:
            return True
    return False
