from typing import List


def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    res = []
    i = j = 0
    inf = float('inf')
    while i < len(nums1) or j < len(nums2):
        a = nums1[i] if i < len(nums1) else inf
        b = nums2[j] if j < len(nums2) else inf
        v = min(a, b)
        if a != b:
            res.append(v)
        while i < len(nums1) and nums1[i] == v:
            i += 1
        while j < len(nums2) and nums2[j] == v:
            j += 1
    return res
