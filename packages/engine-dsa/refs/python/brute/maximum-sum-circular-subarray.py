from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    n = len(nums)
    best = nums[0]
    for i in range(n):
        total = 0
        for length in range(1, n + 1):
            total += nums[(i + length - 1) % n]
            best = max(best, total)
    return best
