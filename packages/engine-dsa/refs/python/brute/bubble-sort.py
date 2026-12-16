from typing import List


def solve(nums: List[int]) -> List[int]:
    a = list(nums)
    for _ in range(len(a) - 1):
        for k in range(len(a) - 1):
            if a[k] > a[k + 1]:
                a[k], a[k + 1] = a[k + 1], a[k]
    return a
