from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> int:
    count = 0
    for mask in range(1 << n):
        ok = True
        for u, v in edges:
            if (mask >> u) & 1 and (mask >> v) & 1:
                ok = False
                break
        if ok:
            count += 1
    return count % 1000000007
