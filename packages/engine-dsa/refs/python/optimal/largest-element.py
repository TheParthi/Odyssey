from typing import List


def solve(nums: List[int]) -> int:
    largest = nums[0]
    for x in nums[1:]:
        if x > largest:
            largest = x
    return largest
