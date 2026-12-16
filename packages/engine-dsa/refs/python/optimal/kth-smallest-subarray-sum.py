from typing import List


def solve(nums: List[int], k: int) -> int:
    lo, hi = min(nums), sum(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        count = 0
        left = 0
        run = 0
        for right, x in enumerate(nums):
            run += x
            while run > mid:
                run -= nums[left]
                left += 1
            count += right - left + 1
        if count >= k:
            hi = mid
        else:
            lo = mid + 1
    return lo
