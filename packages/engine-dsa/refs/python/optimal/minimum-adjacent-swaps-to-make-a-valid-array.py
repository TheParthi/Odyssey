from typing import List


def solve(nums: List[int]) -> int:
    lo = hi = 0
    n = len(nums)
    for k in range(1, n):
        if nums[k] < nums[lo]:
            lo = k
        if nums[k] >= nums[hi]:
            hi = k
    if lo == hi:
        return 0
    if lo > hi:
        return lo + (n - 1 - hi) - 1
    return lo + (n - 1 - hi)
