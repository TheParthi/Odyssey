from typing import List


def solve(cells: List[int], n: int) -> List[int]:
    cur = list(cells)
    for _ in range(n):
        cur = [1 if 0 < i < 7 and cur[i - 1] == cur[i + 1] else 0 for i in range(8)]
    return cur
