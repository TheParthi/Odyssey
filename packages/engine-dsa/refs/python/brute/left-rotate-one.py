from typing import List


def solve(nums: List[int]) -> List[int]:
    if not nums:
        return nums
    out = []
    for i in range(1, len(nums)):
        out.append(nums[i])
    out.append(nums[0])
    for i in range(len(nums)):
        nums[i] = out[i]
    return nums
