from typing import List


def solve(matrix: List[List[int]]) -> int:
    all_values = sorted(v for row in matrix for v in row)
    return all_values[len(all_values) // 2]
