from typing import Any, List, Optional

def solve(arr: List[int]) -> int:
    top = max(arr)
    pts = [0] * (top + 1)
    for v in arr:
        pts[v] += v

    def best(v):
        if v <= 0:
            return 0
        skip = best(v - 1)
        take = best(v - 2) + pts[v]
        return max(skip, take)

    return best(top)
