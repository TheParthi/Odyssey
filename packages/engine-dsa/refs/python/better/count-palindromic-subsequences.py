import sys
from typing import List


def solve(s: str) -> int:
    sys.setrecursionlimit(20000)
    n = len(s)
    memo = [[-1] * n for _ in range(n)]

    def count(i: int, j: int) -> int:
        if i > j:
            return 0
        if i == j:
            return 1
        if memo[i][j] != -1:
            return memo[i][j]
        if s[i] == s[j]:
            memo[i][j] = count(i + 1, j) + count(i, j - 1) + 1
        else:
            memo[i][j] = count(i + 1, j) + count(i, j - 1) - count(i + 1, j - 1)
        return memo[i][j]

    return count(0, n - 1)
