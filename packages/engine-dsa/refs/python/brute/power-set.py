from typing import List


def solve(nums: List[int]) -> List[List[int]]:
    out = []
    for mask in range(1 << len(nums)):
        out.append([nums[k] for k in range(len(nums)) if mask & (1 << k)])
    return out
