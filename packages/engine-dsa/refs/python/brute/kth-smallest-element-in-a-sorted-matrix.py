from typing import Any, List, Optional

def solve(matrix: List[List[int]], k: int) -> int:
    values = []
    for row in matrix:
        for x in row:
            values.append(x)
    values.sort()
    return values[k - 1]
