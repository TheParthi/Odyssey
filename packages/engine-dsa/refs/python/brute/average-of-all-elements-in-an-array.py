from typing import Any, List, Optional


def solve(nums: List[int]) -> float:
    n = len(nums)
    avg = 0.0
    for i in range(n):
        avg += nums[i] / n
    return avg
