int solve(int n) {
    vector<long long> dp(n + 1, 0);
    for (int i = 1; i <= n; i++) {
        dp[i] = dp[i - 1] + 1;
        for (int j = 1; j + 3 <= i; j++) dp[i] = max(dp[i], dp[j] * (i - j - 1));
    }
    return (int)dp[n];
}
