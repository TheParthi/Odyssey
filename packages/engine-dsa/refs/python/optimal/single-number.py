from typing import List


def solve(nums: List[int]) -> int:
    x = 0
    for v in nums:
        x ^= v
    return x
