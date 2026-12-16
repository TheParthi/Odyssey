from typing import List


def solve(nums: List[int]) -> int:
    a = nums[:]
    swaps = 0
    lo = hi = 0
    for k in range(1, len(a)):
        if a[k] < a[lo]:
            lo = k
    for k in range(lo, 0, -1):
        a[k], a[k - 1] = a[k - 1], a[k]
        swaps += 1
    for k in range(1, len(a)):
        if a[k] >= a[hi]:
            hi = k
    for k in range(hi, len(a) - 1):
        a[k], a[k + 1] = a[k + 1], a[k]
        swaps += 1
    return swaps
