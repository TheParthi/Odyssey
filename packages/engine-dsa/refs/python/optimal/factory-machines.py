from typing import List


def solve(nums: List[int], t: int) -> int:
    lo, hi = 1, min(nums) * t
    while lo < hi:
        mid = (lo + hi) // 2
        made = 0
        for k in nums:
            made += mid // k
        if made >= t:
            hi = mid
        else:
            lo = mid + 1
    return lo
