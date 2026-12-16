from typing import List


def solve(r: int) -> List[int]:
    row = []
    for j in range(r):
        val = 1
        for i in range(j):
            val = val * (r - 1 - i) // (i + 1)
        row.append(val)
    return row
