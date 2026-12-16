from typing import Any, List, Optional

def solve(queries: List[int]) -> List[List[int]]:
    out = []
    for n in queries:
        stats = {"calls": 0, "deepest": 0}

        def split(length, depth):
            stats["calls"] += 1
            stats["deepest"] = max(stats["deepest"], depth)
            if length <= 1:
                return
            split(length // 2, depth + 1)
            split(length - length // 2, depth + 1)

        split(n, 1)
        out.append([stats["calls"], stats["deepest"]])
    return out
