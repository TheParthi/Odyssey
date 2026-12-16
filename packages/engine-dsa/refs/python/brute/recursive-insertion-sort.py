import sys
from typing import List


def solve(nums: List[int]) -> List[int]:
    sys.setrecursionlimit(max(1000, len(nums) * 2 + 100))
    a = list(nums)

    def insert(i: int) -> None:
        if i >= len(a):
            return
        j = i
        while j > 0 and a[j - 1] > a[j]:
            a[j - 1], a[j] = a[j], a[j - 1]
            j -= 1
        insert(i + 1)

    insert(1)
    return a
