int solve(int n) {
    long long total = (long long)n * (n + 1) / 2;
    if (total % 2 != 0) return 0;
    int target = (int)(total / 2);
    const long long MOD = 1000000007LL;
    vector<long long> dp(target + 1, 0);
    dp[0] = 1;
    for (int x = 1; x < n; x++)
        for (int s = target; s >= x; s--) dp[s] = (dp[s] + dp[s - x]) % MOD;
    return (int)dp[target];
}
