from typing import Any, List, Optional

def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    left = set(nums1)
    res = []
    for x in nums2:
        if x in left:
            res.append(x)
            left.discard(x)
    return res
