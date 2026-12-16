from typing import Any, List, Optional


def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    in_a = set(nums1)
    in_b = set(nums2)
    result = []
    for x in in_a:
        if x not in in_b:
            result.append(x)
    for x in in_b:
        if x not in in_a:
            result.append(x)
    result.sort()
    return result
