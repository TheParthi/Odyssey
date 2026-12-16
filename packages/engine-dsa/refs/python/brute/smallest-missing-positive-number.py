from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    for c in range(1, len(nums) + 2):
        found = False
        for x in nums:
            if x == c:
                found = True
        if not found:
            return c
    return len(nums) + 1
