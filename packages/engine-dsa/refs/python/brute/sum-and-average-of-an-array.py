from typing import Any, List, Optional


def solve(nums: List[int]) -> Result:
    total = 0
    for i in range(len(nums)):
        total += nums[i]
    again = 0
    for j in range(len(nums)):
        again += nums[j]
    return Result(total, again / len(nums))
