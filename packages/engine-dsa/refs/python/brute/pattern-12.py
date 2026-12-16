from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(n):
        cells = [str(c + 1) if c <= r else str(2 * n - c) if c >= 2 * n - 1 - r else " " for c in range(2 * n)]
        rows.append("".join(cells).rstrip())
    return rows
