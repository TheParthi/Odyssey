from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(n):
        up = "".join(str(i) for i in range(1, r + 2))
        rows.append(up + " " * (2 * (n - r - 1)) + up[::-1])
    return rows
