from typing import Any, List, Optional


def solve(nums1: List[int], nums2: List[int]) -> int:
    best = -1
    for i in range(len(nums1)):
        for j in range(len(nums2)):
            if nums1[i] == nums2[j] and (best == -1 or i + j < best):
                best = i + j
    return best
