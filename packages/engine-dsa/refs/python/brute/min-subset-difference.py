import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(10000)
    total = sum(nums)

    def best(i: int, a: int) -> int:
        if i < 0:
            return abs(total - 2 * a)
        return min(best(i - 1, a + nums[i]), best(i - 1, a))

    return best(len(nums) - 1, 0)
