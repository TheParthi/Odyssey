from typing import List


def solve(nums: List[int]) -> List[int]:
    out = []
    for i in range(len(nums)):
        if all(nums[j] < nums[i] for j in range(i + 1, len(nums))):
            out.append(nums[i])
    return out
