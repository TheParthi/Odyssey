from typing import List


def solve(nums: List[int]) -> List[int]:
    for i in range(len(nums)):
        nums[i] *= 2
    return nums
