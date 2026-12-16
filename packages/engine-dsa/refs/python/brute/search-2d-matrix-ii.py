from typing import List


def solve(matrix: List[List[int]], target: int) -> bool:
    for row in matrix:
        for x in row:
            if x == target:
                return True
    return False
