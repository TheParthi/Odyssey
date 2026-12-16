from typing import Any, List, Optional

def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    a = sorted(nums1)
    b = sorted(nums2)
    res = []
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] < b[j]:
            i += 1
        elif a[i] > b[j]:
            j += 1
        else:
            if not res or res[-1] != a[i]:
                res.append(a[i])
            i += 1
            j += 1
    return res
