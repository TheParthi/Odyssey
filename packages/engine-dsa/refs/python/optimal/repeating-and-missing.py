from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    diff = 0
    sq_diff = 0
    for i, v in enumerate(nums):
        diff += v - (i + 1)
        sq_diff += v * v - (i + 1) * (i + 1)
    s = sq_diff // diff
    repeating = (diff + s) // 2
    missing = repeating - diff
    return [repeating, missing]
