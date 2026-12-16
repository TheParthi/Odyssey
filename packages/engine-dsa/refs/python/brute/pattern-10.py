from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(2 * n - 1):
        cells = ["*" if c < (r + 1 if r < n else 2 * n - 1 - r) else " " for c in range(n)]
        rows.append("".join(cells).rstrip())
    return rows
