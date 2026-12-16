from typing import Any, List, Optional

def solve(n: int, start: int, edges: List[List[int]]) -> List[int]:
    seen = [False] * n
    seen[start] = True
    changed = True
    while changed:
        changed = False
        for u, v in edges:
            if seen[u] and not seen[v]:
                seen[v] = True
                changed = True
    return [c for c in range(n) if seen[c]]
