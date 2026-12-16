from typing import List


def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    where = {}
    for j in range(len(nums2) - 1, -1, -1):
        where.setdefault(nums2[j], []).append(j)
    return [where[x].pop() for x in nums1]
