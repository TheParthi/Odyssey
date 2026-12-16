from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(n):
        cells = [chr(65 + r - abs(c - (n - 1))) if abs(c - (n - 1)) <= r else " " for c in range(2 * n - 1)]
        rows.append("".join(cells).rstrip())
    return rows
