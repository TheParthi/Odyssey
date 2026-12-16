from typing import List


def solve(nums: List[int]) -> int:
    best = 0
    for i in range(len(nums)):
        length = 0
        while i + length < len(nums) and nums[i + length] == 1:
            length += 1
        best = max(best, length)
    return best
