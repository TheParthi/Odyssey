from typing import List


def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    used = [False] * len(nums2)
    out = []
    for x in nums1:
        for j, y in enumerate(nums2):
            if not used[j] and x == y:
                out.append(x)
                used[j] = True
                break
    return out
