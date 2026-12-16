int solve(vector<int>& nums) {
    int n = nums.size();
    if (n < 2) return 0;
    vector<vector<long long>> dp(n, vector<long long>(n, 0));
    for (int i = n - 2; i >= 1; i--) {
        for (int j = i + 1; j < n; j++) {
            long long best = LLONG_MAX;
            for (int k = i; k < j; k++) {
                best = min(best, dp[i][k] + dp[k + 1][j] + (long long)nums[i - 1] * nums[k] * nums[j]);
            }
            dp[i][j] = best;
        }
    }
    return (int)dp[1][n - 1];
}
