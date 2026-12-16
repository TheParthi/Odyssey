from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    if not nums:
        return nums
    first = nums[0]
    for i in range(1, len(nums)):
        nums[i - 1] = nums[i]
    nums[-1] = first
    return nums
