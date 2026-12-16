from typing import Any, List, Optional


def solve(nums: List[int], k: int) -> int:
    best = None
    for i in range(len(nums) - k + 1):
        w = sorted(nums[i:i + k])
        med = w[(k - 1) >> 1]
        cost = 0
        for j in range(k):
            cost += abs(w[j] - med)
        if best is None or cost < best:
            best = cost
    return best
