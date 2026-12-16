from typing import Any, List, Optional


def at_most(nums, g):
    count = {}
    left = total = 0
    for right, v in enumerate(nums):
        count[v] = count.get(v, 0) + 1
        while len(count) > g:
            u = nums[left]
            count[u] -= 1
            if count[u] == 0:
                del count[u]
            left += 1
        total += right - left + 1
    return total


def solve(nums: List[int], k: int) -> int:
    return at_most(nums, k) - at_most(nums, k - 1)