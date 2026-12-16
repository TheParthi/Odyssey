from typing import List


def solve(nums: List[int], colors: List[int]) -> int:
    before, last = 0, nums[0]
    for i in range(1, len(nums)):
        here = max(last, before + nums[i])
        if colors[i] != colors[i - 1]:
            here = last + nums[i]
        before, last = last, here
    return last
