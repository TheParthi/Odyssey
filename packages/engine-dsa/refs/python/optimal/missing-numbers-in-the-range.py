from typing import List


def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    for k in range(n):
        slot = abs(nums[k]) - 1
        if nums[slot] > 0:
            nums[slot] = -nums[slot]
    return [k + 1 for k in range(n) if nums[k] > 0]
