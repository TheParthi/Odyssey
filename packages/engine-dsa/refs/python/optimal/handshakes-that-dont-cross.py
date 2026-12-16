def solve(numPeople: int) -> int:
    MOD = 1000000007
    h = numPeople // 2
    dp = [0] * (h + 1)
    dp[0] = 1
    for i in range(1, h + 1):
        for a in range(i):
            dp[i] = (dp[i] + dp[a] * dp[i - 1 - a]) % MOD
    return dp[h]
