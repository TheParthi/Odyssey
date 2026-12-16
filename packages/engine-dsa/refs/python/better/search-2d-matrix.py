from typing import List


def solve(mat: List[List[int]], target: int) -> bool:
    m = len(mat[0])
    for row in mat:
        if target < row[0] or target > row[m - 1]:
            continue
        lo, hi = 0, m - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if row[mid] == target:
                return True
            if row[mid] < target:
                lo = mid + 1
            else:
                hi = mid - 1
        return False
    return False
