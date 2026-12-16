from typing import List


def solve(secret: List[int], target: int) -> int:
    def get(k):
        return 2147483647 if k >= len(secret) else secret[k]

    lo, hi = 0, 1
    v = get(hi)
    while v < target:
        lo = hi
        hi *= 2
        v = get(hi)
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        v = get(mid)
        if v == target:
            return mid
        if v < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
