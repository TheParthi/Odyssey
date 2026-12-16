from typing import List


def solve(nums: List[int]) -> int:
    best = hi = lo = nums[0]
    for x in nums[1:]:
        a, b = hi * x, lo * x
        hi = max(x, a, b)
        lo = min(x, a, b)
        best = max(best, hi)
    return best
