def solve(n: int) -> int:
    MOD = 1000000007
    dp = [0] * (n + 1)
    dp[0] = 1
    for coin in (1, 2, 6):
        for s in range(coin, n + 1):
            dp[s] = (dp[s] + dp[s - coin]) % MOD
    ans = dp[n]
    if n >= 4:
        ans = (ans + dp[n - 4]) % MOD
    if n >= 8:
        ans = (ans + dp[n - 8]) % MOD
    return ans
