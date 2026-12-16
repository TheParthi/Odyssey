from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    first = {0: -1}
    pre = 0
    best = 0
    for j in range(len(nums1)):
        pre += nums1[j] - nums2[j]
        if pre in first:
            best = max(best, j - first[pre])
        else:
            first[pre] = j
    return best
