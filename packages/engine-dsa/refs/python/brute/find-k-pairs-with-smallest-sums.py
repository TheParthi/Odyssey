from typing import Any, List, Optional

def solve(nums1: List[int], nums2: List[int], k: int) -> List[List[int]]:
    pairs = []
    for i in range(len(nums1)):
        for j in range(len(nums2)):
            pairs.append((nums1[i] + nums2[j], i, j))
    pairs.sort()
    return [[nums1[i], nums2[j]] for _, i, j in pairs[:k]]
