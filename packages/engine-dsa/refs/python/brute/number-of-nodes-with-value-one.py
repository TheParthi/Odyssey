import sys
from typing import List


def solve(n: int, queries: List[int]) -> int:
    sys.setrecursionlimit(10000)
    bit = [0] * (n + 1)

    def flip(v):
        if v > n:
            return
        bit[v] = 1 - bit[v]
        flip(2 * v)
        flip(2 * v + 1)

    for q in queries:
        flip(q)
    count = 0
    for v in range(1, n + 1):
        count += bit[v]
    return count
