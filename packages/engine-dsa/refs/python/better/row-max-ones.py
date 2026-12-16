from typing import List


def solve(mat: List[List[int]]) -> int:
    best_row, best_count = -1, 0
    for i, row in enumerate(mat):
        m = len(row)
        lo, hi = 0, m
        while lo < hi:
            mid = (lo + hi) // 2
            if row[mid] == 1:
                hi = mid
            else:
                lo = mid + 1
        if m - lo > best_count:
            best_count, best_row = m - lo, i
    return best_row
