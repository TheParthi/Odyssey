import sys
from typing import List


def solve(matrix: List[List[int]]) -> int:
    sys.setrecursionlimit(10000)
    rows, cols = len(matrix), len(matrix[0])
    memo = [[0] * cols for _ in range(rows)]

    def walk(r, c):
        if memo[r][c]:
            return memo[r][c]
        longest = 1
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and matrix[nr][nc] > matrix[r][c]:
                longest = max(longest, 1 + walk(nr, nc))
        memo[r][c] = longest
        return longest

    return max(walk(i, j) for i in range(rows) for j in range(cols))
