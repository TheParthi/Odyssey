from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    el1 = el2 = None
    c1 = c2 = 0
    for x in nums:
        if c1 == 0 and x != el2:
            el1, c1 = x, 1
        elif c2 == 0 and x != el1:
            el2, c2 = x, 1
        elif x == el1:
            c1 += 1
        elif x == el2:
            c2 += 1
        else:
            c1 -= 1
            c2 -= 1
    res = []
    for el in (el1, el2):
        if el is not None and nums.count(el) > len(nums) // 3:
            res.append(el)
    return sorted(res)
