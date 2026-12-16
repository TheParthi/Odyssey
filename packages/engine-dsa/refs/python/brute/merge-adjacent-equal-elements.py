from typing import List


def solve(nums: List[int]) -> List[int]:
    a = list(nums)
    i = 0
    while i < len(a) - 1:
        if a[i] == a[i + 1]:
            a[i : i + 2] = [a[i] * 2]
            i = 0
        else:
            i += 1
    return a
