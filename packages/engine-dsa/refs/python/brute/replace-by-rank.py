from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    out = []
    for x in nums:
        smaller = set()
        for y in nums:
            if y < x:
                smaller.add(y)
        out.append(len(smaller) + 1)
    return out
