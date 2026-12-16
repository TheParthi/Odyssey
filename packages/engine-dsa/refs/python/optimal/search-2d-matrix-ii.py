from typing import Any, List, Optional

def solve(matrix: List[List[int]], target: int) -> bool:
    i, j = 0, len(matrix[0]) - 1
    while i < len(matrix) and j >= 0:
        value = matrix[i][j]
        if value == target:
            return True
        if value > target:
            j -= 1
        else:
            i += 1
    return False
