from typing import Any, List, Optional


def solve(nums1: List[int], nums2: List[int]) -> int:
    best = 0
    n = len(nums1)
    for i in range(n):
        gap = 0
        for j in range(i, n):
            gap += nums1[j] - nums2[j]
            if gap == 0 and j - i + 1 > best:
                best = j - i + 1
    return best
