from typing import List


def solve(rooks: List[List[int]]) -> int:
    rows = sorted(r[0] for r in rooks)
    cols = sorted(r[1] for r in rooks)
    return sum(abs(rows[i] - i) + abs(cols[i] - i) for i in range(len(rooks)))
