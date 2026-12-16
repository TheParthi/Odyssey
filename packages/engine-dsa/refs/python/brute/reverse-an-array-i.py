from typing import Any, List, Optional


def solve(nums: List[int]) -> List[int]:
    out = []
    for i in range(len(nums) - 1, -1, -1):
        out.append(nums[i])
    return out
