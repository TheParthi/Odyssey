from typing import List


def solve(nums: List[int]) -> int:
    best = nums[0]
    for x in nums[1:]:
        if x > best:
            best = x
    return best
