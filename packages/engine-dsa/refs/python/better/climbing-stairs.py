def solve(n: int) -> int:
    memo = [0] * (n + 1)

    def ways(k):
        if k <= 1:
            return 1
        if memo[k] != 0:
            return memo[k]
        memo[k] = ways(k - 1) + ways(k - 2)
        return memo[k]

    return ways(n)
