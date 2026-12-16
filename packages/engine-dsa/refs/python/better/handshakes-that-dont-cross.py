import sys


def solve(numPeople: int) -> int:
    sys.setrecursionlimit(10000)
    MOD = 1000000007
    memo = [-1] * (numPeople + 1)

    def ways(m: int) -> int:
        if m == 0:
            return 1
        if memo[m] != -1:
            return memo[m]
        total = 0
        for a in range(0, m, 2):
            total = (total + ways(a) * ways(m - 2 - a)) % MOD
        memo[m] = total
        return total

    return ways(numPeople)
