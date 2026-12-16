from typing import Any, List, Optional

def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    res = []
    for x in nums1:
        found = False
        for y in nums2:
            if x == y:
                found = True
                break
        if found and x not in res:
            res.append(x)
    return res
