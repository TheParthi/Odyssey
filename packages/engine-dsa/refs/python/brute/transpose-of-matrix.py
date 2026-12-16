from typing import List


def solve(mat: List[List[int]]) -> List[List[int]]:
    n = len(mat)
    m = len(mat[0])
    res = []
    for r in range(m):
        row = []
        for c in range(n):
            for i in range(n):
                for j in range(m):
                    if i == c and j == r:
                        row.append(mat[i][j])
        res.append(row)
    return res
