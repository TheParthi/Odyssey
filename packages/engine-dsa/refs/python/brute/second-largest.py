from typing import List


def solve(nums: List[int]) -> int:
    s = sorted(nums)
    largest = s[-1]
    for i in range(len(s) - 2, -1, -1):
        if s[i] != largest:
            return s[i]
    return -1
