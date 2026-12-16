from typing import List


def solve(nums: List[int]) -> int:
    ops = 0
    for i in range(1, len(nums)):
        if nums[i] != nums[i - 1]:
            ops += 1
    return ops
