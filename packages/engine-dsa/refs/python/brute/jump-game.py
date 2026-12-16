import sys
from typing import List


def solve(nums: List[int]) -> bool:
    sys.setrecursionlimit(max(1000, len(nums) + 100))

    def can_reach(i):
        if i >= len(nums) - 1:
            return True
        for step in range(nums[i], 0, -1):
            if can_reach(i + step):
                return True
        return False

    return can_reach(0)
