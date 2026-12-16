from typing import Any, List, Optional

def solve(target: int, nums: List[int]) -> int:
    n = len(nums)
    best = float("inf")
    for i in range(n):
        for j in range(i, n):
            total = 0
            for k in range(i, j + 1):
                total += nums[k]
            if total >= target:
                best = min(best, j - i + 1)
    return 0 if best == float("inf") else best
