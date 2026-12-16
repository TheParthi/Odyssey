from typing import List


def solve(nums: List[int]) -> int:
    count = run = 0
    for i, x in enumerate(nums):
        run = run + 1 if i > 0 and x > nums[i - 1] else 1
        count += run
    return count
