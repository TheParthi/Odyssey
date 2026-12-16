from typing import Any, List, Optional

def solve(mat: List[List[int]]) -> List[int]:
    n, m = len(mat), len(mat[0])
    lo, hi = 0, m - 1
    while True:
        mid = (lo + hi) // 2
        row = 0
        for r in range(1, n):
            if mat[r][mid] > mat[row][mid]:
                row = r
        left = mat[row][mid - 1] if mid > 0 else -1
        right = mat[row][mid + 1] if mid < m - 1 else -1
        if mat[row][mid] > left and mat[row][mid] > right:
            return [row, mid]
        if left > mat[row][mid]:
            hi = mid - 1
        else:
            lo = mid + 1
