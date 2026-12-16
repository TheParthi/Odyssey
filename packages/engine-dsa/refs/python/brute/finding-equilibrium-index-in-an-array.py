from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    n = len(nums)
    for i in range(n):
        left = 0
        for a in range(i):
            left += nums[a]
        right = 0
        for b in range(i + 1, n):
            right += nums[b]
        if left == right:
            return i
    return -1
