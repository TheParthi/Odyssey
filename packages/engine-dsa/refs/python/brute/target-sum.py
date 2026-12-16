import sys
from typing import List


def solve(nums: List[int], target: int) -> int:
    sys.setrecursionlimit(10000)

    def ways(i: int, s: int) -> int:
        if i == len(nums):
            return 1 if s == target else 0
        return ways(i + 1, s + nums[i]) + ways(i + 1, s - nums[i])

    return ways(0, 0)
