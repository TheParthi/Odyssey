from typing import Any, List, Optional


def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    result = []
    for x in nums1:
        if x not in nums2 and x not in result:
            result.append(x)
    for y in nums2:
        if y not in nums1 and y not in result:
            result.append(y)
    result.sort()
    return result
