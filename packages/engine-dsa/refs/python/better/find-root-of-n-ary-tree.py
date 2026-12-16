from typing import Any, List, Optional


def solve(rows: List[Row]) -> int:
    is_child = set()
    for row in rows:
        for k in row.kids:
            is_child.add(k)
    root = -1
    for row in rows:
        if row.val not in is_child:
            root = row.val
    return root
