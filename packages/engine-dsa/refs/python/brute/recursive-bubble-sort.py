import sys
from typing import List


def solve(nums: List[int]) -> List[int]:
    sys.setrecursionlimit(max(1000, len(nums) * 2 + 100))
    a = list(nums)

    def run(end: int) -> None:
        if end <= 0:
            return
        for k in range(end):
            if a[k] > a[k + 1]:
                a[k], a[k + 1] = a[k + 1], a[k]
        run(end - 1)

    run(len(a) - 1)
    return a
