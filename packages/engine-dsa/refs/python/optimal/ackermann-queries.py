from typing import Any, List, Optional

def solve(queries: List[List[int]]) -> List[int]:
    out = []
    for m, n in queries:
        value = n + 1
        if m == 1:
            value = n + 2
        elif m == 2:
            value = 2 * n + 3
        elif m == 3:
            value = 2 ** (n + 3) - 3
        out.append(value)
    return out
