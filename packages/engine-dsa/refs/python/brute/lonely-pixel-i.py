from typing import Any, List, Optional


def solve(picture: List[str]) -> int:
    m = len(picture)
    n = len(picture[0])
    lonely = 0
    for i in range(m):
        for j in range(n):
            if picture[i][j] != 'B':
                continue
            in_row = 0
            in_col = 0
            for k in range(n):
                if picture[i][k] == 'B':
                    in_row += 1
            for k in range(m):
                if picture[k][j] == 'B':
                    in_col += 1
            if in_row == 1 and in_col == 1:
                lonely += 1
    return lonely
