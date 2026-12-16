from math import gcd


def solve(n: int) -> int:
    memo = {}

    def ways(mask, i):
        if i > n:
            return 1
        if mask in memo:
            return memo[mask]
        total = 0
        for v in range(1, n + 1):
            if not mask & (1 << (v - 1)) and gcd(v, i) == 1:
                total += ways(mask | (1 << (v - 1)), i + 1)
        memo[mask] = total
        return total

    return ways(0, 1)
