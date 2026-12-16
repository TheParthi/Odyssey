from typing import Any, List, Optional

def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    out: List[int] = []
    i = j = 0
    while i < len(nums1) and j < len(nums2):
        if nums1[i] < nums2[j]:
            i += 1
        elif nums1[i] > nums2[j]:
            j += 1
        else:
            out.append(nums1[i])
            i += 1
            j += 1
    return out
