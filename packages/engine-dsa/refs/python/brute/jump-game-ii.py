import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(max(1000, len(nums) + 100))
    n = len(nums)

    def fewest(i):
        if i >= n - 1:
            return 0
        best = float("inf")
        for step in range(1, nums[i] + 1):
            best = min(best, 1 + fewest(i + step))
        return best

    return fewest(0)
