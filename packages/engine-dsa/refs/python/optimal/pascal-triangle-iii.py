from typing import Any, List, Optional

def solve(n: int) -> List[List[int]]:
    rows: List[List[int]] = []
    for i in range(n):
        row = [1]
        for j in range(1, i):
            row.append(rows[i - 1][j - 1] + rows[i - 1][j])
        if i > 0:
            row.append(1)
        rows.append(row)
    return rows
