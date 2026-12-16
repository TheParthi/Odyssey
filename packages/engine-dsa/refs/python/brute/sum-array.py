import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(max(1000, len(nums) + 100))

    def sum_from(i):
        if i == len(nums):
            return 0
        return nums[i] + sum_from(i + 1)

    return sum_from(0)
