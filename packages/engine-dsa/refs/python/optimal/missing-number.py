from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    missing = n * (n + 1) // 2
    for x in nums:
        missing -= x
    return missing
