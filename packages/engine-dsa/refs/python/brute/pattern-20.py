from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(2 * n - 1):
        cells = ["*" if min(c, 2 * n - 1 - c) < (r + 1 if r < n else 2 * n - 1 - r) else " " for c in range(2 * n)]
        rows.append("".join(cells).rstrip())
    return rows
