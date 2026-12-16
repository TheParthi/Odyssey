from typing import List


def solve(matrix: List[List[int]]) -> List[int]:
    return [sum(row) for row in matrix]
