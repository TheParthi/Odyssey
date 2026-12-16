from typing import List


def solve(matrix: List[List[int]]) -> List[int]:
    sums = []
    for target in range(len(matrix)):
        total = 0
        for r in range(len(matrix)):
            for c in range(len(matrix[r])):
                if r == target:
                    total += matrix[r][c]
        sums.append(total)
    return sums
