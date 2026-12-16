from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    first = nums[0]
    last = nums[0]
    for x in nums:
        last = x
    return first + last
