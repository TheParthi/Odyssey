from typing import Any, List, Optional


def at_most(nums, g):
    left = odd = count = 0
    for right, v in enumerate(nums):
        odd += v % 2
        while odd > g:
            odd -= nums[left] % 2
            left += 1
        count += right - left + 1
    return count


def solve(nums: List[int], k: int) -> int:
    return at_most(nums, k) - at_most(nums, k - 1)