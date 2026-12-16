from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(n):
        cells = [chr(65 + r) if c <= r else " " for c in range(n)]
        rows.append("".join(cells).rstrip())
    return rows
