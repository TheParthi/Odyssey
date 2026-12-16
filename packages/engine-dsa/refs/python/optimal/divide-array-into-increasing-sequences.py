from typing import List


def solve(nums: List[int], k: int) -> bool:
    most = run = 0
    for i in range(len(nums)):
        run = run + 1 if i > 0 and nums[i] == nums[i - 1] else 1
        most = max(most, run)
    return most * k <= len(nums)
