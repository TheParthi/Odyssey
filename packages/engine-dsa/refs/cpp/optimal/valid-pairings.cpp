int solve(vector<vector<int>>& comp) {
    const int MOD = 1000000007;
    int n = comp.size();
    int full = (1 << n) - 1;
    vector<int> dp(full + 1, 0);
    dp[0] = 1;
    for (int mask = 0; mask < full; mask++) {
        if (dp[mask] == 0) continue;
        int i = __builtin_popcount(mask);
        for (int j = 0; j < n; j++)
            if (comp[i][j] == 1 && !((mask >> j) & 1)) {
                int nm = mask | (1 << j);
                dp[nm] = (dp[nm] + dp[mask]) % MOD;
            }
    }
    return dp[full];
}
