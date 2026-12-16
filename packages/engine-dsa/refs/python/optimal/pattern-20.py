from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(2 * n - 1):
        k = r + 1 if r < n else 2 * n - 1 - r
        rows.append("*" * k + " " * (2 * (n - k)) + "*" * k)
    return rows
