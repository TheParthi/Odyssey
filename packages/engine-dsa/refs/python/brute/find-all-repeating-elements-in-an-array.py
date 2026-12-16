from typing import Any, List, Optional


def solve(nums: List[int]) -> List[int]:
    out = []
    for x in nums:
        count = 0
        for y in nums:
            if y == x:
                count += 1
        if count > 1 and x not in out:
            out.append(x)
    return out
