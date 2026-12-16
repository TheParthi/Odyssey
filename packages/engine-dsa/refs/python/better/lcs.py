import sys


def solve(a: str, b: str) -> int:
    sys.setrecursionlimit(10000)
    memo = [[-1] * (len(b) + 1) for _ in range(len(a) + 1)]

    def f(i, j):
        if i == 0 or j == 0:
            return 0
        if memo[i][j] != -1:
            return memo[i][j]
        memo[i][j] = 1 + f(i - 1, j - 1) if a[i - 1] == b[j - 1] else max(f(i - 1, j), f(i, j - 1))
        return memo[i][j]

    return f(len(a), len(b))
