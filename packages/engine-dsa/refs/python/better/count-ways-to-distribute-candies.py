import sys


def solve(n: int, k: int) -> int:
    sys.setrecursionlimit(10000)
    MOD = 1000000007
    memo = [[-1] * (k + 1) for _ in range(n + 1)]

    def count(i: int, j: int) -> int:
        if i == 0:
            return 1 if j == 0 else 0
        if j == 0 or j > i:
            return 0
        if memo[i][j] != -1:
            return memo[i][j]
        memo[i][j] = (count(i - 1, j) * j + count(i - 1, j - 1)) % MOD
        return memo[i][j]

    return count(n, k)
