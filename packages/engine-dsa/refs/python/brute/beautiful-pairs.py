from typing import List


def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    best = -1
    pair = [0, 1]
    for i in range(len(nums1)):
        for j in range(i + 1, len(nums1)):
            d = abs(nums1[i] - nums1[j]) + abs(nums2[i] - nums2[j])
            if best == -1 or d < best:
                best = d
                pair = [i, j]
    return pair
