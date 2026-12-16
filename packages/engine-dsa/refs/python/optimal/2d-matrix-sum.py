from typing import List


def solve(matrix: List[List[int]]) -> int:
    total = 0
    for row in matrix:
        for x in row:
            total += x
    return total
