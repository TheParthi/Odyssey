from typing import List


def solve(n: int) -> List[List[int]]:
    rows = []
    for i in range(n):
        row = []
        for j in range(i + 1):
            val = 1
            for k in range(j):
                val = val * (i - k) // (k + 1)
            row.append(val)
        rows.append(row)
    return rows
