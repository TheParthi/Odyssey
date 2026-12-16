import sys


def solve(n: int) -> bool:
    sys.setrecursionlimit(10000)
    memo = [-1] * (n + 1)

    def grundy(m: int) -> int:
        if m == 1:
            return 0
        if m == 2:
            return 1
        if memo[m] != -1:
            return memo[m]
        memo[m] = (grundy(m - 2) + 1) ^ (grundy(m - 1) + 1)
        return memo[m]

    return grundy(n) != 0
