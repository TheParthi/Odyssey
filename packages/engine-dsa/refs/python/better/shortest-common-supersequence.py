import sys
from typing import List


def solve(str1: str, str2: str) -> str:
    sys.setrecursionlimit(20000)
    memo = [[None] * (len(str2) + 1) for _ in range(len(str1) + 1)]

    def scs(i: int, j: int) -> str:
        if i == 0 or j == 0:
            return str1[:i] + str2[:j]
        if memo[i][j] is not None:
            return memo[i][j]
        if str1[i - 1] == str2[j - 1]:
            memo[i][j] = scs(i - 1, j - 1) + str1[i - 1]
        else:
            a = scs(i - 1, j) + str1[i - 1]
            b = scs(i, j - 1) + str2[j - 1]
            memo[i][j] = a if len(a) <= len(b) else b
        return memo[i][j]

    return scs(len(str1), len(str2))
