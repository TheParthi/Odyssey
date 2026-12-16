from collections import deque
from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[int]:
    rev = [[] for _ in range(n)]
    outdeg = [0] * n
    for u, v in edges:
        rev[v].append(u)
        outdeg[u] += 1
    queue = deque(u for u in range(n) if outdeg[u] == 0)
    safe = [False] * n
    while queue:
        v = queue.popleft()
        safe[v] = True
        for u in rev[v]:
            outdeg[u] -= 1
            if outdeg[u] == 0:
                queue.append(u)
    return [u for u in range(n) if safe[u]]
