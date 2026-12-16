from typing import Any, List, Optional

def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    out: List[int] = []
    i = j = 0
    while i < len(nums1) or j < len(nums2):
        if j >= len(nums2) or (i < len(nums1) and nums1[i] <= nums2[j]):
            nxt = nums1[i]
            i += 1
        else:
            nxt = nums2[j]
            j += 1
        if not out or out[-1] != nxt:
            out.append(nxt)
    return out
