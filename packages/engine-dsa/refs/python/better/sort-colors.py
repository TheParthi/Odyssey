from typing import List


def solve(nums: List[int]) -> List[int]:
    c0 = nums.count(0)
    c1 = nums.count(1)
    for k in range(len(nums)):
        nums[k] = 0 if k < c0 else 1 if k < c0 + c1 else 2
    return nums
