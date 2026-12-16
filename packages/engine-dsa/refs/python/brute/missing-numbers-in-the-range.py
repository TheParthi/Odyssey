from typing import Any, List, Optional


def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    missing = []
    for v in range(1, n + 1):
        found = False
        for k in range(n):
            if nums[k] == v:
                found = True
                break
        if not found:
            missing.append(v)
    return missing
