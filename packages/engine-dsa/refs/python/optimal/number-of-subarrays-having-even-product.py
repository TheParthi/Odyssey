from typing import List


def solve(nums: List[int]) -> int:
    count = 0
    last_even = -1
    for i, x in enumerate(nums):
        if x % 2 == 0:
            last_even = i
        count += last_even + 1
    return count
