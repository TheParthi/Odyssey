import sys
from typing import List


def solve(s: str, t: str) -> int:
    sys.setrecursionlimit(20000)
    MOD = 1000000007
    memo = [[None] * (len(t) + 1) for _ in range(len(s) + 1)]

    def ways(i: int, j: int) -> int:
        if j == 0:
            return 1
        if i < j:
            return 0
        if memo[i][j] is not None:
            return memo[i][j]
        if s[i - 1] == t[j - 1]:
            memo[i][j] = (ways(i - 1, j - 1) + ways(i - 1, j)) % MOD
        else:
            memo[i][j] = ways(i - 1, j)
        return memo[i][j]

    return ways(len(s), len(t))
