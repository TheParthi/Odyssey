from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(2 * n - 1):
        cells = [str(n - min(r, c, 2 * n - 2 - r, 2 * n - 2 - c)) for c in range(2 * n - 1)]
        rows.append("".join(cells).rstrip())
    return rows
