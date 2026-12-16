from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    diff = {}
    for a, b in zip(nums1, nums2):
        diff[a] = diff.get(a, 0) + 1
        diff[b] = diff.get(b, 0) - 1
    cost = 0
    for d in diff.values():
        if d % 2:
            return -1
        if d > 0:
            cost += d // 2
    return cost
