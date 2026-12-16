def solve(n: int) -> int:
    dp = [0] * (n + 1)
    for i in range(1, n + 1):
        dp[i] = dp[i - 1] + 1
        j = 1
        while j + 3 <= i:
            dp[i] = max(dp[i], dp[j] * (i - j - 1))
            j += 1
    return dp[n]
