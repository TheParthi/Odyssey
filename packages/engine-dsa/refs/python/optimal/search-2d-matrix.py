from typing import Any, List, Optional

def solve(mat: List[List[int]], target: int) -> bool:
    n, m = len(mat), len(mat[0])
    lo, hi = 0, n * m - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        value = mat[mid // m][mid % m]
        if value == target:
            return True
        if value < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return False
