from typing import Any, List, Optional

def solve(mat: List[List[int]]) -> int:
    best_row = -1
    j = len(mat[0]) - 1
    for i, row in enumerate(mat):
        while j >= 0 and row[j] == 1:
            j -= 1
            best_row = i
    return best_row
