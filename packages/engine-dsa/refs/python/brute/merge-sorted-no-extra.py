from typing import List


def solve(nums1: List[int], m: int, nums2: List[int], n: int) -> List[int]:
    for j in range(n):
        if m + j < len(nums1):
            nums1[m + j] = nums2[j]
        else:
            nums1.append(nums2[j])
    nums1.sort()
    return nums1
