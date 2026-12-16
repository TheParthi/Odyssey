int solve(vector<int>& strength) {
    int n = strength.size();
    vector<long long> dp(1 << n, LLONG_MAX);
    dp[0] = 0;
    for (int mask = 0; mask < (1 << n); mask++) {
        if (dp[mask] == LLONG_MAX) continue;
        int placed = __builtin_popcount(mask);
        for (int i = 0; i < n; i++) {
            if (!((mask >> i) & 1)) {
                long long cand = dp[mask] + ((long long)strength[i] + placed) / (placed + 1);
                if (cand < dp[mask | (1 << i)]) dp[mask | (1 << i)] = cand;
            }
        }
    }
    return (int)dp[(1 << n) - 1];
}
