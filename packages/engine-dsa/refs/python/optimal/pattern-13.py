from typing import List


def solve(n: int) -> List[str]:
    rows = []
    for r in range(n):
        start = r * (r + 1) // 2 + 1
        rows.append(" ".join(str(start + i) for i in range(r + 1)))
    return rows
