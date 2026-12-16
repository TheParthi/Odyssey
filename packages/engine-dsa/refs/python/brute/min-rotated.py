from typing import List


def solve(nums: List[int]) -> int:
    low = nums[0]
    for x in nums[1:]:
        if x < low:
            low = x
    return low
