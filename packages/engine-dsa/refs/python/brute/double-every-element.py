from typing import List


def solve(nums: List[int]) -> List[int]:
    doubled = []
    for x in nums:
        doubled.append(x * 2)
    for i in range(len(nums)):
        nums[i] = doubled[i]
    return nums
