from typing import List


def solve(matrix: List[List[int]]) -> List[int]:
    sums = [0] * len(matrix[0])
    for row in matrix:
        for c, v in enumerate(row):
            sums[c] += v
    return sums
