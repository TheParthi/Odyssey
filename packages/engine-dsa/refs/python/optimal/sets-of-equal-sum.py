def solve(n: int) -> int:
    total = n * (n + 1) // 2
    if total % 2 != 0:
        return 0
    target = total // 2
    MOD = 1000000007
    dp = [0] * (target + 1)
    dp[0] = 1
    for x in range(1, n):
        for s in range(target, x - 1, -1):
            dp[s] = (dp[s] + dp[s - x]) % MOD
    return dp[target]
