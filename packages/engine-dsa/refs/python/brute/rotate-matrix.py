from typing import List


def solve(matrix: List[List[int]]) -> List[List[int]]:
    n = len(matrix)
    out = [[0] * n for _ in range(n)]
    for i in range(n):
        for j in range(n):
            out[j][n - 1 - i] = matrix[i][j]
    return out
