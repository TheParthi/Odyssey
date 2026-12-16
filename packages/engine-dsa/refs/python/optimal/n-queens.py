from typing import Any, List, Optional

def solve(n: int) -> List[List[str]]:
    out: List[List[str]] = []
    cols: List[int] = []
    col_used, diag, anti = set(), set(), set()

    def place(row: int) -> None:
        if row == n:
            out.append(['.' * c + 'Q' + '.' * (n - c - 1) for c in cols])
            return
        for c in range(n):
            if c in col_used or (row - c) in diag or (row + c) in anti:
                continue
            col_used.add(c); diag.add(row - c); anti.add(row + c); cols.append(c)
            place(row + 1)
            col_used.discard(c); diag.discard(row - c); anti.discard(row + c); cols.pop()

    place(0)
    return out
