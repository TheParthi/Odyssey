from typing import Any, List, Optional

def solve(nums: List[int]) -> bool:
    for i in range(1, len(nums)):
        if nums[i] < nums[i - 1]:
            return False
    return True
