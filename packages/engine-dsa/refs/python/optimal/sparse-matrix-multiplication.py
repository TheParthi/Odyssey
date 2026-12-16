from typing import List


def _compress(mat: List[List[int]]) -> List[List[tuple]]:
    return [[(c, v) for c, v in enumerate(row) if v != 0] for row in mat]


def solve(mat1: List[List[int]], mat2: List[List[int]]) -> List[List[int]]:
    m, n = len(mat1), len(mat2[0])
    rows1 = _compress(mat1)
    rows2 = _compress(mat2)
    ans = [[0] * n for _ in range(m)]
    for i in range(m):
        for p, a in rows1[i]:
            for j, b in rows2[p]:
                ans[i][j] += a * b
    return ans
