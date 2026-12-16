import sys

def solve(n: int, k: int) -> int:
    sys.setrecursionlimit(10000)
    memo = [-1] * (n + 1)

    def ways(i):
        if i == 1:
            return k
        if i == 2:
            return k * k
        if memo[i] != -1:
            return memo[i]
        memo[i] = (k - 1) * (ways(i - 1) + ways(i - 2))
        return memo[i]

    return ways(n)
