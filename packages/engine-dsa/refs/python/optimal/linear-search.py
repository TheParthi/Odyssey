from typing import Any, List, Optional

def solve(nums: List[int], target: int) -> int:
    for i, v in enumerate(nums):
        if v == target:
            return i
    return -1
