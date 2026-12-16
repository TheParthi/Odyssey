from typing import List


def solve(mat: List[List[int]]) -> List[List[int]]:
    n, m = len(mat), len(mat[0])
    res = [[0] * n for _ in range(m)]
    for i in range(n):
        for j in range(m):
            res[j][i] = mat[i][j]
    return res
