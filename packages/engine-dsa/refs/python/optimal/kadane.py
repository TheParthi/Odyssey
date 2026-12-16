from typing import List


def solve(nums: List[int]) -> int:
    best, cur = nums[0], 0
    for x in nums:
        cur = x if cur <= 0 else cur + x
        best = max(best, cur)
    return best
