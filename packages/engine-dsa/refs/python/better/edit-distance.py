import sys
from typing import List


def solve(start: str, target: str) -> int:
    sys.setrecursionlimit(20000)
    memo = [[-1] * (len(target) + 1) for _ in range(len(start) + 1)]

    def ed(i: int, j: int) -> int:
        if i == 0:
            return j
        if j == 0:
            return i
        if memo[i][j] != -1:
            return memo[i][j]
        if start[i - 1] == target[j - 1]:
            memo[i][j] = ed(i - 1, j - 1)
        else:
            memo[i][j] = 1 + min(ed(i, j - 1), ed(i - 1, j), ed(i - 1, j - 1))
        return memo[i][j]

    return ed(len(start), len(target))
