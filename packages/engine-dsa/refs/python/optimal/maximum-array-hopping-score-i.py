from typing import List


def solve(nums: List[int]) -> int:
    score = top = 0
    for j in range(len(nums) - 1, 0, -1):
        top = max(top, nums[j])
        score += top
    return score
