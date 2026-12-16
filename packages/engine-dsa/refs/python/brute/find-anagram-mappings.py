from typing import Any, List, Optional


def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    used = [False] * len(nums2)
    out = []
    for x in nums1:
        for j in range(len(nums2)):
            if not used[j] and nums2[j] == x:
                used[j] = True
                out.append(j)
                break
    return out
