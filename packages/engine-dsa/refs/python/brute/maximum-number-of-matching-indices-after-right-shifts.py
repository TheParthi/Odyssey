from typing import Any, List, Optional


def solve(nums1: List[int], nums2: List[int]) -> int:
    n = len(nums1)
    cur = list(nums1)
    best = 0
    for _ in range(n):
        match = 0
        for i in range(n):
            if cur[i] == nums2[i]:
                match += 1
        best = max(best, match)
        cur = [cur[-1]] + cur[:-1]
    return best
