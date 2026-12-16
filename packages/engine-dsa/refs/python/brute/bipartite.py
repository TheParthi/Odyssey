from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> bool:
    for mask in range(1 << n):
        ok = True
        for u, v in edges:
            if ((mask >> u) & 1) == ((mask >> v) & 1):
                ok = False
                break
        if ok:
            return True
    return False
