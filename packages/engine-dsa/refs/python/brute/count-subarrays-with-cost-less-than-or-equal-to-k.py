from typing import List


def solve(nums: List[int], k: int) -> int:
    n = len(nums)
    count = 0
    for l in range(n):
        hi = lo = nums[l]
        for r in range(l, n):
            hi = max(hi, nums[r])
            lo = min(lo, nums[r])
            if (hi - lo) * (r - l + 1) <= k:
                count += 1
    return count
