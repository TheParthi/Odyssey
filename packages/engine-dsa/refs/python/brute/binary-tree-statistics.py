from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[int]:
    if n == 0:
        return [-1, 0, 0, 0]
    height = 0
    leaves = 0
    for v in range(n):
        depth = 0
        cur = v
        while cur != 0:
            cur = next(e for e in edges if e[1] == cur)[0]
            depth += 1
        height = max(height, depth)
        if not any(e[0] == v for e in edges):
            leaves += 1
    return [height, n, leaves, n - leaves]
