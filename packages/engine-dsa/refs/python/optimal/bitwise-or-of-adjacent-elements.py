from typing import List


def solve(nums: List[int]) -> List[int]:
    return [nums[i] | nums[i + 1] for i in range(len(nums) - 1)]
