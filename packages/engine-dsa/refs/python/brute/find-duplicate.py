from typing import List


def solve(nums: List[int]) -> int:
    s = sorted(nums)
    i = 1
    while s[i] != s[i - 1]:
        i += 1
    return s[i]
