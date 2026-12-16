from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(n):
        first = (r + 1) % 2
        rows.append("".join(str((first + i) % 2) for i in range(r + 1)))
    return rows
