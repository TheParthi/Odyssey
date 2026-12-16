from typing import Any, List, Optional


def _gcd(a, b):
    while b != 0:
        a, b = b, a % b
    return a


def solve(nums: List[int], k: int) -> int:
    n = len(nums)
    best = 0
    for i in range(n):
        g = 0
        total = 0
        for j in range(i, n):
            g = _gcd(g, nums[j])
            total += nums[j]
            if j - i + 1 >= k:
                best = max(best, total * g)
    return best
