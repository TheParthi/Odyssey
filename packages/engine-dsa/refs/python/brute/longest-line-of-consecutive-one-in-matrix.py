from typing import List


def solve(mat: List[List[int]]) -> int:
    m, n = len(mat), len(mat[0])
    dirs = ((0, 1), (1, 0), (1, 1), (1, -1))
    best = 0
    for r in range(m):
        for c in range(n):
            for dr, dc in dirs:
                length = 0
                while r + length * dr < m and 0 <= c + length * dc < n and mat[r + length * dr][c + length * dc] == 1:
                    length += 1
                best = max(best, length)
    return best
