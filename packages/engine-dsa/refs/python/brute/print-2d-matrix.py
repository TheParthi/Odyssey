from typing import List


def solve(matrix: List[List[int]]) -> str:
    lines = []
    for r in range(len(matrix)):
        parts = []
        for c in range(len(matrix[r])):
            parts.append(str(matrix[r][c]))
        lines.append(' '.join(parts))
    return '\n'.join(lines)
