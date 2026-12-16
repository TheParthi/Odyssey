import sys
from typing import List


def solve(expr: str) -> int:
    sys.setrecursionlimit(20000)
    n = len(expr)
    memo = [[None] * n for _ in range(n)]

    def f(i: int, j: int):
        if i == j:
            return (1, 0) if expr[i] == 'T' else (0, 1)
        if memo[i][j] is not None:
            return memo[i][j]
        yes = 0
        total = 0
        for k in range(i + 1, j, 2):
            lt, lf = f(i, k - 1)
            rt, rf = f(k + 1, j)
            op = expr[k]
            yes += lt * rt if op == '&' else (lt * rt + lt * rf + lf * rt if op == '|' else lt * rf + lf * rt)
            total += (lt + lf) * (rt + rf)
        memo[i][j] = (yes, total - yes)
        return memo[i][j]

    return f(0, n - 1)[0]
