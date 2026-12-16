from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> bool:
    can = [False] * (k + 1)
    can[0] = True
    for x in nums:
        for s in range(k, x - 1, -1):
            if can[s - x]:
                can[s] = True
    return can[k]
