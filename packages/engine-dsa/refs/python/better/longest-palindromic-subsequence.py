import sys
from typing import List


def solve(s: str) -> int:
    sys.setrecursionlimit(20000)
    n = len(s)
    memo = [[None] * n for _ in range(n)]

    def best(i: int, j: int) -> int:
        if i > j:
            return 0
        if i == j:
            return 1
        if memo[i][j] is not None:
            return memo[i][j]
        if s[i] == s[j]:
            memo[i][j] = 2 + best(i + 1, j - 1)
        else:
            memo[i][j] = max(best(i + 1, j), best(i, j - 1))
        return memo[i][j]

    return best(0, n - 1)
