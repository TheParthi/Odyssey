from typing import List


def solve(matrix: List[List[int]], x: int) -> bool:
    seen = set()
    for r in range(len(matrix)):
        for c in range(len(matrix[r])):
            seen.add(matrix[r][c])
    return x in seen
