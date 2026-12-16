from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(n):
        cells = [str((r + c + 1) % 2) if c <= r else " " for c in range(n)]
        rows.append("".join(cells).rstrip())
    return rows
