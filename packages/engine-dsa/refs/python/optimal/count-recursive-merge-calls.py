from typing import Any, List, Optional

def solve(queries: List[int]) -> List[List[int]]:
    out = []
    for n in queries:
        calls = 1 if n <= 1 else 2 * n - 1
        depth = 1
        length = n
        while length > 1:
            length -= length // 2
            depth += 1
        out.append([calls, depth])
    return out
