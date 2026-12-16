from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    count = 0
    n = len(nums1)
    for i in range(n):
        for j in range(i + 1, n):
            if nums1[i] + nums1[j] > nums2[i] + nums2[j]:
                count += 1
    return count
