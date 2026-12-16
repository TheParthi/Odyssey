from typing import Any, List, Optional

def solve(matrix: List[List[int]]) -> int:
    n, m = len(matrix), len(matrix[0])
    half = (n * m) // 2
    lo = min(row[0] for row in matrix)
    hi = max(row[-1] for row in matrix)
    while lo <= hi:
        mid = (lo + hi) // 2
        count = 0
        for row in matrix:
            a, b = 0, m
            while a < b:
                k = (a + b) // 2
                if row[k] <= mid:
                    a = k + 1
                else:
                    b = k
            count += a
        if count <= half:
            lo = mid + 1
        else:
            hi = mid - 1
    return lo
