from bisect import bisect_left, insort
from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    right = nums[:]
    for k in range(n - 2, -1, -1):
        right[k] = max(right[k], right[k + 1])
    left = []
    best = 0
    for j in range(n - 1):
        lo = bisect_left(left, nums[j])
        if lo > 0 and right[j + 1] > nums[j]:
            best = max(best, left[lo - 1] - nums[j] + right[j + 1])
        insort(left, nums[j])
    return best
