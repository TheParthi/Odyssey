from typing import Any, List, Optional

def solve(target: int, nums: List[int]) -> int:
    best = float('inf')
    s = 0
    left = 0
    for right in range(len(nums)):
        s += nums[right]
        while s >= target:
            best = min(best, right - left + 1)
            s -= nums[left]
            left += 1
    return 0 if best == float('inf') else best
