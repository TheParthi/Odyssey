import sys
from typing import List


def solve(nums: List[int]) -> str:
    sys.setrecursionlimit(10000 + 2 * len(nums))

    def show(lst):
        if len(lst) == 1:
            return str(lst[0])
        last = lst[-1]
        rest = show(lst[:-1])
        return str(last) + ' ' + rest

    return show(nums)
