from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    blocks = 1
    for i in range(1, len(nums)):
        if nums[i] != nums[i - 1]:
            blocks += 1
    return blocks
