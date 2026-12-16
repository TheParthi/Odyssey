from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> List[int]:
    out = []
    for i in range(len(nums) - k + 1):
        w = sorted(nums[i:i + k])
        out.append(w[(k - 1) >> 1])
    return out
