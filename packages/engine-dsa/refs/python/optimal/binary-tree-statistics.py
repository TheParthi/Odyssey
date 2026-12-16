from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[int]:
    if n == 0:
        return [-1, 0, 0, 0]
    kids = [[] for _ in range(n)]
    for u, v in edges:
        kids[u].append(v)
    level = [0]
    height = -1
    leaves = 0
    while level:
        height += 1
        nxt = []
        for node in level:
            if not kids[node]:
                leaves += 1
            nxt.extend(kids[node])
        level = nxt
    return [height, n, leaves, n - leaves]
