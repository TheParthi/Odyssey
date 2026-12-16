from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> float:
    best = float("-inf")
    for i in range(len(nums) - k + 1):
        total = 0
        for j in range(i, i + k):
            total += nums[j]
        if total > best:
            best = total
    return best / k
