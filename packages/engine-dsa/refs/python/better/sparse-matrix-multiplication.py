from typing import List


def solve(mat1: List[List[int]], mat2: List[List[int]]) -> List[List[int]]:
    m, k, n = len(mat1), len(mat2), len(mat2[0])
    ans = [[0] * n for _ in range(m)]
    for i in range(m):
        for p in range(k):
            if mat1[i][p] == 0:
                continue
            for j in range(n):
                ans[i][j] += mat1[i][p] * mat2[p][j]
    return ans
