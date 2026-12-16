long long solve(vector<int>& power) {
    int n = power.size(), full = 1 << n;
    vector<long long> dp(full, -1);
    dp[0] = 0;
    for (int mask = 1; mask < full; mask++) {
        int gain = __builtin_popcount(mask);
        for (int i = 0; i < n; i++)
            if ((mask >> i) & 1) {
                long long cand = dp[mask ^ (1 << i)] + (power[i] + gain - 1LL) / gain;
                if (dp[mask] == -1 || cand < dp[mask]) dp[mask] = cand;
            }
    }
    return dp[full - 1];
}
