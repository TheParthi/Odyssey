from typing import List


def solve(matrix: List[List[int]], x: int) -> bool:
    for row in matrix:
        for v in row:
            if v == x:
                return True
    return False
