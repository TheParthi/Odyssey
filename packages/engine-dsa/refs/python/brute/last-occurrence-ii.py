import sys
from typing import List


def solve(nums: List[int], target: int) -> int:
    sys.setrecursionlimit(10000 + 2 * len(nums))

    def scan(i, best):
        if i == len(nums):
            return best
        if nums[i] == target:
            best = i
        return scan(i + 1, best)

    return scan(0, -1)
