from typing import List


def solve(mat: List[List[int]]) -> List[int]:
    n, m = len(mat), len(mat[0])

    def at(r: int, c: int) -> int:
        return -1 if r < 0 or r >= n or c < 0 or c >= m else mat[r][c]

    for r in range(n):
        for c in range(m):
            v = mat[r][c]
            if v > at(r - 1, c) and v > at(r + 1, c) and v > at(r, c - 1) and v > at(r, c + 1):
                return [r, c]
    return [-1, -1]
