import sys


def solve(n: int) -> int:
    sys.setrecursionlimit(10000)
    MOD = 1000000007
    memo = [-1] * (n + 1)

    def d(m):
        if m == 1:
            return 0
        if m == 2:
            return 1
        if memo[m] != -1:
            return memo[m]
        memo[m] = (m - 1) * ((d(m - 1) + d(m - 2)) % MOD) % MOD
        return memo[m]

    return d(n)
