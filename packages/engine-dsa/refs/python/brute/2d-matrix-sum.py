from typing import Any, List, Optional


def solve(matrix: List[List[int]]) -> int:
    flat = []
    for row in matrix:
        for x in row:
            flat.append(x)
    total = 0
    for k in range(len(flat)):
        total += flat[k]
    return total
