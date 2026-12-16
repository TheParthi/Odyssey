from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    sums = [0]
    for x in nums:
        sums = sums + [s + x for s in sums]
    ans = 0
    for s in sums:
        ans |= s
    return ans
