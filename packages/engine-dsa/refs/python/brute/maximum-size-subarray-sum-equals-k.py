from typing import Any, List, Optional


def solve(nums: List[int], k: int) -> int:
    best = 0
    n = len(nums)
    for i in range(n):
        total = 0
        for j in range(i, n):
            total += nums[j]
            if total == k and j - i + 1 > best:
                best = j - i + 1
    return best
