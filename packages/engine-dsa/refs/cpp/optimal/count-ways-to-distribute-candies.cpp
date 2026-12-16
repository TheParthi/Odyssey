int solve(int n, int k) {
    const long long MOD = 1000000007LL;
    vector<long long> dp(k + 1, 0);
    dp[0] = 1;
    for (int i = 1; i <= n; i++) {
        for (int j = min(i, k); j >= 1; j--) dp[j] = (dp[j] * j + dp[j - 1]) % MOD;
        dp[0] = 0;
    }
    return (int)dp[k];
}
