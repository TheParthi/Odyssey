from typing import List


def solve(nums: List[int], k: int) -> int:
    a = nums[:]
    want, lo, hi = k - 1, 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) >> 1
        a[mid], a[hi] = a[hi], a[mid]
        pivot = a[hi]
        store = lo
        for j in range(lo, hi):
            if a[j] < pivot:
                a[store], a[j] = a[j], a[store]
                store += 1
        a[store], a[hi] = a[hi], a[store]
        if store == want:
            return a[store]
        elif store < want:
            lo = store + 1
        else:
            hi = store - 1
    return a[lo]
