import sys
from typing import List


def solve(n: int, cuts: List[int]) -> int:
    sys.setrecursionlimit(20000)
    c = [0] + sorted(cuts) + [n]
    memo = [[-1] * len(c) for _ in c]

    def f(i: int, j: int) -> int:
        if i > j:
            return 0
        if memo[i][j] != -1:
            return memo[i][j]
        best = float('inf')
        for p in range(i, j + 1):
            best = min(best, c[j + 1] - c[i - 1] + f(i, p - 1) + f(p + 1, j))
        memo[i][j] = best
        return best

    return f(1, len(c) - 2)
