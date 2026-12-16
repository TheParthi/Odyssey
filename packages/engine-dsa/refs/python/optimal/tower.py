from bisect import bisect_right
from typing import List


def solve(nums: List[int]) -> int:
    tops = []
    for x in nums:
        i = bisect_right(tops, x)
        if i == len(tops):
            tops.append(x)
        else:
            tops[i] = x
    return len(tops)
