import sys
from typing import List


def solve(s: str) -> int:
    sys.setrecursionlimit(20000)
    n = len(s)
    memo = [[None] * n for _ in range(n)]

    def ins(i: int, j: int) -> int:
        if i >= j:
            return 0
        if memo[i][j] is not None:
            return memo[i][j]
        if s[i] == s[j]:
            memo[i][j] = ins(i + 1, j - 1)
        else:
            memo[i][j] = 1 + min(ins(i + 1, j), ins(i, j - 1))
        return memo[i][j]

    return ins(0, n - 1)
