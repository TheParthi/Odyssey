from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    prev2, prev1 = 0, nums[0]
    for i in range(1, len(nums)):
        take = nums[i] + prev2
        prev2, prev1 = prev1, max(take, prev1)
    return prev1
