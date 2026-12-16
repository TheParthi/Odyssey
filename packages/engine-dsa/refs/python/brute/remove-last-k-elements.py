from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> List[int]:
    out = []
    keep = len(nums) - k
    for i in range(keep):
        out.append(nums[i])
    return out
