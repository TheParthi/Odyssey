int solve(int minLength, int maxLength, int oneGroup, int zeroGroup) {
    const long long MOD = 1000000007LL;
    vector<long long> dp(maxLength + 1, 0);
    dp[0] = 1;
    long long ans = 0;
    for (int i = 1; i <= maxLength; i++) {
        if (i >= oneGroup) dp[i] = (dp[i] + dp[i - oneGroup]) % MOD;
        if (i >= zeroGroup) dp[i] = (dp[i] + dp[i - zeroGroup]) % MOD;
        if (i >= minLength) ans = (ans + dp[i]) % MOD;
    }
    return (int)ans;
}
