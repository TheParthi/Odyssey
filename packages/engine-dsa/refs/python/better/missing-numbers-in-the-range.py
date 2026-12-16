from typing import Any, List, Optional


def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    seen = [False] * (n + 1)
    for x in nums:
        if 0 <= x <= n:
            seen[x] = True
    missing = []
    for v in range(1, n + 1):
        if not seen[v]:
            missing.append(v)
    return missing
