from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(n):
        cells = [str(r * (r + 1) // 2 + c + 1) if c <= r else "" for c in range(n)]
        rows.append(" ".join(cells).rstrip())
    return rows
