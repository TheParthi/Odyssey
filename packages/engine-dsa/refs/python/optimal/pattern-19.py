from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(2 * n):
        k = r if r < n else 2 * n - 1 - r
        stars = "*" * (n - k)
        rows.append(stars + " " * (2 * k) + stars)
    return rows
