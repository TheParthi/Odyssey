from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    n = len(nums)
    best = 0
    for j in range(1, n - 1):
        a = 0
        c = 0
        for i in range(j):
            if nums[i] < nums[j] and nums[i] > a:
                a = nums[i]
        for k in range(j + 1, n):
            if nums[k] > nums[j] and nums[k] > c:
                c = nums[k]
        if a > 0 and c > 0:
            best = max(best, a - nums[j] + c)
    return best
