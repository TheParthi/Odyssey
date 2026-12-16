def solve(minLength: int, maxLength: int, oneGroup: int, zeroGroup: int) -> int:
    MOD = 1000000007
    dp = [0] * (maxLength + 1)
    dp[0] = 1
    ans = 0
    for i in range(1, maxLength + 1):
        if i >= oneGroup:
            dp[i] = (dp[i] + dp[i - oneGroup]) % MOD
        if i >= zeroGroup:
            dp[i] = (dp[i] + dp[i - zeroGroup]) % MOD
        if i >= minLength:
            ans = (ans + dp[i]) % MOD
    return ans
