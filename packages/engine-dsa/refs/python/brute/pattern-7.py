from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(n):
        cells = ["*" if n - 1 - r <= c <= n - 1 + r else " " for c in range(2 * n - 1)]
        rows.append("".join(cells).rstrip())
    return rows
