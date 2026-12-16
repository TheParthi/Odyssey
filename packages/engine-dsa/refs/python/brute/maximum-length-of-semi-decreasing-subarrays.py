from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    best = 0
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] > nums[j]:
                best = max(best, j - i + 1)
    return best
