def solve(n: int) -> int:
    MOD = 1000000007
    dp = [1]
    for s in range(1, n + 1):
        total = 0
        for face in range(1, min(6, s) + 1):
            total = (total + dp[s - face]) % MOD
        dp.append(total)
    return dp[n]
