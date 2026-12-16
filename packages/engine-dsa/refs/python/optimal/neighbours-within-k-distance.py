from bisect import bisect_left, bisect_right
from typing import List


def solve(nums: List[int], k: int) -> List[int]:
    a = sorted(nums)
    out = []
    for x in nums:
        left = bisect_left(a, x - k)
        out.append(bisect_right(a, x + k, left) - left)
    return out
