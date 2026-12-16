from typing import List


def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    out = []
    for x in nums1 + nums2:
        if x not in out:
            out.append(x)
    out.sort()
    return out
