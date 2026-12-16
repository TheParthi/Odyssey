from typing import Any, List, Optional


def solve(rows: List[Row]) -> int:
    root = -1
    for i in range(len(rows)):
        found = False
        for j in range(len(rows)):
            if rows[i].val in rows[j].kids:
                found = True
        if not found:
            root = rows[i].val
    return root
