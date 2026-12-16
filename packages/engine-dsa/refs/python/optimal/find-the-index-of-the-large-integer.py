from typing import List


def solve(arr: List[int]) -> int:
    def compare_sub(l, r, x, y):
        left = sum(arr[l:r + 1])
        right = sum(arr[x:y + 1])
        return (left > right) - (left < right)

    lo, hi = 0, len(arr) - 1
    while lo < hi:
        half = (hi - lo + 1) // 2
        cmp = compare_sub(lo, lo + half - 1, hi - half + 1, hi)
        if cmp == 0:
            return lo + half
        if cmp > 0:
            hi = lo + half - 1
        else:
            lo = hi - half + 1
    return lo
