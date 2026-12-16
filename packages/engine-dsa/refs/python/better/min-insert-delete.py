import sys
from typing import List


def solve(str1: str, str2: str) -> int:
    sys.setrecursionlimit(20000)
    memo = [[None] * (len(str2) + 1) for _ in range(len(str1) + 1)]

    def ops(i: int, j: int) -> int:
        if i == 0 or j == 0:
            return i + j
        if memo[i][j] is not None:
            return memo[i][j]
        if str1[i - 1] == str2[j - 1]:
            memo[i][j] = ops(i - 1, j - 1)
        else:
            memo[i][j] = 1 + min(ops(i - 1, j), ops(i, j - 1))
        return memo[i][j]

    return ops(len(str1), len(str2))
