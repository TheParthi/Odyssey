from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> List[int]:
    out = []
    for i in range(len(nums) - k + 1):
        w = sorted(nums[i:i + k])
        med = w[(k - 1) >> 1]
        out.append(sum(abs(x - med) for x in w))
    return out
