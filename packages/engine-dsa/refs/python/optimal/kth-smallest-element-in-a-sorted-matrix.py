from typing import Any, List, Optional

def solve(matrix: List[List[int]], k: int) -> int:
    n = len(matrix)
    lo, hi = matrix[0][0], matrix[n - 1][n - 1]
    while lo < hi:
        mid = (lo + hi) // 2
        count, col = 0, n - 1
        for r in range(n):
            while col >= 0 and matrix[r][col] > mid:
                col -= 1
            count += col + 1
        if count >= k:
            hi = mid
        else:
            lo = mid + 1
    return lo
