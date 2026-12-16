import sys


def solve(n: int, m: int, k: int) -> int:
    sys.setrecursionlimit(10000)
    MOD = 1000000007
    evens = m // 2
    odds = m - evens
    memo = {}

    def ways(i: int, last_even: int, left: int) -> int:
        if left < 0:
            return 0
        if i == n:
            return 1 if left == 0 else 0
        key = (i, last_even, left)
        if key in memo:
            return memo[key]
        via_odd = odds * ways(i + 1, 0, left) % MOD
        via_even = evens * ways(i + 1, 1, left - last_even) % MOD
        memo[key] = (via_odd + via_even) % MOD
        return memo[key]

    return ways(0, 0, k)
