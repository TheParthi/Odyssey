from typing import List


def solve(nums: List[int]) -> float:
    total = 0
    for x in nums:
        total += x
    return total / len(nums)
