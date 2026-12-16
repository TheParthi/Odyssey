from typing import Any, List, Optional


def solve(picture: List[str], target: int) -> int:
    count = 0
    for r in range(len(picture)):
        for c in range(len(picture[r])):
            if picture[r][c] != 'B':
                continue
            in_row = picture[r].count('B')
            rows_with_b = [row for row in picture if row[c] == 'B']
            if in_row != target or len(rows_with_b) != target:
                continue
            if all(row == picture[r] for row in rows_with_b):
                count += 1
    return count
