from typing import Any, List, Optional


def solve(nums: List[int]) -> bool:
    reach = 0
    for i, v in enumerate(nums):
        if i > reach:
            return False
        reach = max(reach, i + v)
    return True
