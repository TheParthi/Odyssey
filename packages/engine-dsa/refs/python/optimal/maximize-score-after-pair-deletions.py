from typing import List


def solve(nums: List[int]) -> int:
    total = sum(nums)
    if len(nums) % 2 == 1:
        keep = min(nums)
    else:
        keep = min(nums[i] + nums[i + 1] for i in range(len(nums) - 1))
    return total - keep
