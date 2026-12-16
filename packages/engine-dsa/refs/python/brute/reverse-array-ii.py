from typing import List


def solve(nums: List[int]) -> List[int]:
    copy = []
    for i in range(len(nums) - 1, -1, -1):
        copy.append(nums[i])
    for i in range(len(nums)):
        nums[i] = copy[i]
    return nums
