from typing import List


def solve(nums: List[int], k: int) -> List[int]:
    best = 0
    for i in range(1, len(nums) - k + 1):
        if nums[i] > nums[best]:
            best = i
    return nums[best:best + k]
