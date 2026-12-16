import sys
from typing import List


def solve(nums: List[int]) -> List[int]:
    sys.setrecursionlimit(10000)
    a = sorted(nums)
    best: List[int] = []

    def pick(i: int, chosen: List[int], last: int) -> None:
        nonlocal best
        if i == len(a):
            if len(chosen) > len(best):
                best = chosen
            return
        if a[i] % last == 0:
            pick(i + 1, chosen + [a[i]], a[i])
        pick(i + 1, chosen, last)

    pick(0, [], 1)
    return best
