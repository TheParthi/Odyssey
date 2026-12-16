int solve(vector<int>& heights, int k) {
    int n = heights.size();
    vector<long long> dp(n, 0);
    for (int i = 1; i < n; i++) {
        dp[i] = LLONG_MAX;
        for (int j = 1; j <= k && j <= i; j++) {
            dp[i] = min(dp[i], dp[i - j] + abs(heights[i] - heights[i - j]));
        }
    }
    return (int)dp[n - 1];
}
