from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> float:
    s = sum(nums[:k])
    best = s
    for i in range(k, len(nums)):
        s += nums[i] - nums[i - k]
        if s > best:
            best = s
    return best / k
