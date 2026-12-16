import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(10000)
    best_len = 0
    count = 0

    def pick(i: int, last: float, length: int) -> None:
        nonlocal best_len, count
        if i == len(nums):
            if length > best_len:
                best_len, count = length, 0
            count += 1 if length == best_len else 0
            return
        if nums[i] > last:
            pick(i + 1, nums[i], length + 1)
        pick(i + 1, last, length)

    pick(0, float('-inf'), 0)
    return count
