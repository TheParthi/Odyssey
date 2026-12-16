from typing import List


def solve(matrix: List[List[int]]) -> str:
    return '\n'.join(' '.join(str(v) for v in row) for row in matrix)
