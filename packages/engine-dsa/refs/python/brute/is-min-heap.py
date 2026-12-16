from typing import Any, List, Optional

def solve(nums: List[int]) -> bool:
    for j in range(1, len(nums)):
        a = (j - 1) >> 1
        while a >= 0:
            if nums[a] > nums[j]:
                return False
            a = -1 if a == 0 else (a - 1) >> 1
    return True
