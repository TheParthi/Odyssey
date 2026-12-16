from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(2 * n - 1):
        d = min(r, 2 * n - 2 - r)
        left = "".join(str(n - i) for i in range(d))
        middle = str(n - d) * (2 * n - 1 - 2 * d)
        rows.append(left + middle + left[::-1])
    return rows
