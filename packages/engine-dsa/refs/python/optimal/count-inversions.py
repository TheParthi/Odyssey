from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    a = nums[:]
    buf = [0] * len(a)

    def sort(lo: int, hi: int) -> int:
        if hi - lo <= 1:
            return 0
        mid = (lo + hi) // 2
        count = sort(lo, mid) + sort(mid, hi)
        i, j = lo, mid
        for k in range(lo, hi):
            if j >= hi or (i < mid and a[i] <= a[j]):
                buf[k] = a[i]
                i += 1
            else:
                count += mid - i
                buf[k] = a[j]
                j += 1
        a[lo:hi] = buf[lo:hi]
        return count

    return sort(0, len(a))
