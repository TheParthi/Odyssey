import sys
from typing import List


def solve(nums: List[int], target: int) -> int:
    sys.setrecursionlimit(10000 + 2 * len(nums))

    def count(lst):
        if len(lst) == 0:
            return 0
        here = 1 if lst[0] == target else 0
        rest = count(lst[1:])
        return here + rest

    return count(nums)
