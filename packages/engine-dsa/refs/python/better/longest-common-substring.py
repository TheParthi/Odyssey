import sys
from typing import List


def solve(str1: str, str2: str) -> int:
    sys.setrecursionlimit(10000)
    memo = [[None] * (len(str2) + 1) for _ in range(len(str1) + 1)]

    def run(i: int, j: int) -> int:
        if i == 0 or j == 0 or str1[i - 1] != str2[j - 1]:
            return 0
        if memo[i][j] is not None:
            return memo[i][j]
        memo[i][j] = 1 + run(i - 1, j - 1)
        return memo[i][j]

    best = 0
    for i in range(1, len(str1) + 1):
        for j in range(1, len(str2) + 1):
            best = max(best, run(i, j))
    return best
