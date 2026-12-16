int solve(int n, int m) {
    const int MOD = 1000000007;
    int full = 1 << n;
    vector<int> dp(full, 0);
    dp[0] = 1;
    for (int j = 0; j < m; j++) {
        for (int i = 0; i < n; i++) {
            vector<int> next(full, 0);
            int bit = 1 << i;
            for (int mask = 0; mask < full; mask++) {
                if (dp[mask] == 0) continue;
                if (mask & bit) next[mask ^ bit] = (next[mask ^ bit] + dp[mask]) % MOD;
                else {
                    next[mask | bit] = (next[mask | bit] + dp[mask]) % MOD;
                    if (i + 1 < n && (mask & (bit << 1)) == 0) next[mask | (bit << 1)] = (next[mask | (bit << 1)] + dp[mask]) % MOD;
                }
            }
            dp = next;
        }
    }
    return dp[0];
}
