from typing import List


def solve(rows: List[Row]) -> int:
    total = 0
    for r in rows:
        total += r.val
        for k in r.kids:
            total -= k
    return total
