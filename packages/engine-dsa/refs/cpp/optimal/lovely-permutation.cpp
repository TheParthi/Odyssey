int solve(vector<int>& nums, int k) {
    int n = nums.size();
    int full = (1 << n) - 1;
    const long long INF = LLONG_MAX;
    vector<long long> dp(full + 1, INF);
    vector<int> cnt(full + 1, 0);
    dp[0] = 0;
    for (int mask = 0; mask < full; mask++) {
        if (dp[mask] == INF) continue;
        int i = cnt[mask];
        for (int v = max(0, i - k); v <= min(n - 1, i + k); v++) {
            if ((mask >> v) & 1) continue;
            int next = mask | (1 << v);
            cnt[next] = i + 1;
            dp[next] = min(dp[next], dp[mask] + (long long)abs(nums[i] - v));
        }
    }
    return (int)dp[full];
}
