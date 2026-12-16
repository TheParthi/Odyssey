from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    d = sorted(x - y for x, y in zip(nums1, nums2))
    n = len(d)
    count = 0
    for i in range(n):
        lo, hi = i + 1, n
        while lo < hi:
            mid = (lo + hi) // 2
            if d[i] + d[mid] > 0:
                hi = mid
            else:
                lo = mid + 1
        count += n - lo
    return count
