int solve(int n) {
    const long long MOD = 1000000007LL;
    vector<long long> dp(n + 1, 0);
    dp[0] = 1;
    for (int coin : {1, 2, 6})
        for (int s = coin; s <= n; s++) dp[s] = (dp[s] + dp[s - coin]) % MOD;
    long long ans = dp[n];
    if (n >= 4) ans = (ans + dp[n - 4]) % MOD;
    if (n >= 8) ans = (ans + dp[n - 8]) % MOD;
    return (int)ans;
}
