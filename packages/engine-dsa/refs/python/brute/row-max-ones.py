from typing import List


def solve(mat: List[List[int]]) -> int:
    best_row, best_count = -1, 0
    for i, row in enumerate(mat):
        count = sum(row)
        if count > best_count:
            best_count, best_row = count, i
    return best_row
