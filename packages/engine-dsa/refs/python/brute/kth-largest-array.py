from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> int:
    a = sorted(nums, reverse=True)
    return a[k - 1]
