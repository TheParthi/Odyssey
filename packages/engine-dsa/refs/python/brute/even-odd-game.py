from typing import Any, List, Optional

def solve(nums: List[int]) -> str:
    n = len(nums)
    memo = {}

    def diff(mask, first):
        if mask == (1 << n) - 1:
            return 0
        if mask in memo:
            return memo[mask]
        best = float('-inf')
        for i in range(n):
            if mask & (1 << i):
                continue
            x = nums[i]
            gain = (x if x % 2 == 0 else 0) if first else (x if x % 2 == 1 else 0)
            best = max(best, gain - diff(mask | (1 << i), not first))
        memo[mask] = best
        return best

    d = diff(0, True)
    if d > 0:
        return 'First'
    if d < 0:
        return 'Second'
    return 'Draw'
