from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    best = -1
    for x in nums:
        count = 0
        for y in nums:
            if y == x:
                count += 1
        if count == 1 and x > best:
            best = x
    return best
