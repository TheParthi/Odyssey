from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(n):
        up = "".join(chr(65 + i) for i in range(r + 1))
        rows.append(" " * (n - r - 1) + up + up[::-1][1:])
    return rows
