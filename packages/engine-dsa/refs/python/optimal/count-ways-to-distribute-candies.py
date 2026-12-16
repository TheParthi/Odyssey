def solve(n: int, k: int) -> int:
    MOD = 1000000007
    dp = [0] * (k + 1)
    dp[0] = 1
    for i in range(1, n + 1):
        for j in range(min(i, k), 0, -1):
            dp[j] = (dp[j] * j + dp[j - 1]) % MOD
        dp[0] = 0
    return dp[k]
