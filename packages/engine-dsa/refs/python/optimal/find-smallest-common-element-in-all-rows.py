from typing import List


def solve(mat: List[List[int]]) -> int:
    count = {}
    for c in range(len(mat[0])):
        for r in range(len(mat)):
            x = mat[r][c]
            count[x] = count.get(x, 0) + 1
            if count[x] == len(mat):
                return x
    return -1
