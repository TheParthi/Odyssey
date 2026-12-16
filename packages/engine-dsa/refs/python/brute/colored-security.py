import sys
from typing import List


def solve(nums: List[int], colors: List[int]) -> int:
    sys.setrecursionlimit(10000 + 4 * len(nums))

    def go(i, took_prev):
        if i == len(nums):
            return 0
        best = go(i + 1, False)
        if not took_prev or colors[i] != colors[i - 1]:
            take = nums[i] + go(i + 1, True)
            best = max(best, take)
        return best

    return go(0, False)
