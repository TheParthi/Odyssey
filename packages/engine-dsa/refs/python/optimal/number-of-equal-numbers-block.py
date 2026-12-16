from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    start = 0
    blocks = 0
    while start < n:
        value = nums[start]
        lo, hi = start, n - 1
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if nums[mid] == value:
                lo = mid
            else:
                hi = mid - 1
        blocks += 1
        start = lo + 1
    return blocks
