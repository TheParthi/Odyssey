from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(n):
        edge = r == 0 or r == n - 1
        middle = ("*" if edge else " ") * max(0, n - 2)
        rows.append("*" if n == 1 else "*" + middle + "*")
    return rows
