from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> int:
    total = 0
    for i in range(len(nums)):
        x = 0
        for j in range(i, len(nums)):
            x ^= nums[j]
            if x >= k:
                total += 1
    return total
