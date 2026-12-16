from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(n):
        cells = ["*" if r == 0 or r == n - 1 or c == 0 or c == n - 1 else " " for c in range(n)]
        rows.append("".join(cells).rstrip())
    return rows
