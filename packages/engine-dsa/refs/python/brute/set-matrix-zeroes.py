from typing import List


def solve(matrix: List[List[int]]) -> List[List[int]]:
    m, n = len(matrix), len(matrix[0])
    copy = [row[:] for row in matrix]
    for i in range(m):
        for j in range(n):
            if matrix[i][j] == 0:
                for c in range(n):
                    copy[i][c] = 0
                for r in range(m):
                    copy[r][j] = 0
    return copy
