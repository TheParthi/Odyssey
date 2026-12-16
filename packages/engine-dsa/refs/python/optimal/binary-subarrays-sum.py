from typing import Any, List, Optional


def at_most(nums, g):
    if g < 0:
        return 0
    left = total = count = 0
    for right, v in enumerate(nums):
        total += v
        while total > g:
            total -= nums[left]
            left += 1
        count += right - left + 1
    return count


def solve(nums: List[int], goal: int) -> int:
    return at_most(nums, goal) - at_most(nums, goal - 1)