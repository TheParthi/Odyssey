from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    first = {0: -1}
    s = 0
    best = 0
    for i, v in enumerate(nums):
        s += v
        if s in first:
            best = max(best, i - first[s])
        else:
            first[s] = i
    return best
