from typing import List


def solve(nums: List[int], k: int) -> int:
    n = len(nums)
    lo = hi = k
    low = best = nums[k]
    while lo > 0 or hi < n - 1:
        if lo == 0:
            hi += 1
        elif hi == n - 1:
            lo -= 1
        elif nums[lo - 1] >= nums[hi + 1]:
            lo -= 1
        else:
            hi += 1
        low = min(low, nums[lo], nums[hi])
        best = max(best, low * (hi - lo + 1))
    return best
