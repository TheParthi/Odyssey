from typing import List


def solve(nums: List[int]) -> bool:
    seen = set()
    lo = hi = nums[0]
    for x in nums:
        if x in seen:
            return False
        seen.add(x)
        lo = min(lo, x)
        hi = max(hi, x)
    return hi - lo + 1 == len(nums)
