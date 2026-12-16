from typing import List


def solve(nums: List[int]) -> int:
    at = 0
    for i in range(1, len(nums)):
        if nums[i] < nums[at]:
            at = i
    return at
