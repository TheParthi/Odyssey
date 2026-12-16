from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    a = sorted(nums1)
    b = sorted(nums2, reverse=True)
    return sum(x * y for x, y in zip(a, b))
