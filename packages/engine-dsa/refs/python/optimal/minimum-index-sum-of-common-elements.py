from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    first = {}
    for j, v in enumerate(nums2):
        if v not in first:
            first[v] = j
    best = -1
    for i, v in enumerate(nums1):
        if v in first:
            s = i + first[v]
            if best == -1 or s < best:
                best = s
    return best
