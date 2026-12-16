from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    a = nums[:]
    buf = [0] * len(a)

    def sort(lo: int, hi: int) -> int:
        if hi - lo <= 1:
            return 0
        mid = (lo + hi) // 2
        count = sort(lo, mid) + sort(mid, hi)
        j = mid
        for i in range(lo, mid):
            while j < hi and a[i] > 2 * a[j]:
                j += 1
            count += j - mid
        p, q = lo, mid
        for k in range(lo, hi):
            if q >= hi or (p < mid and a[p] <= a[q]):
                buf[k] = a[p]
                p += 1
            else:
                buf[k] = a[q]
                q += 1
        a[lo:hi] = buf[lo:hi]
        return count

    return sort(0, len(a))
