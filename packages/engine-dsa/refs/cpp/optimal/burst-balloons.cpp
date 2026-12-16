int solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> a(n + 2, 1);
    for (int i = 0; i < n; i++) a[i + 1] = nums[i];
    vector<vector<int>> dp(n + 2, vector<int>(n + 2, 0));
    for (int i = n; i >= 1; i--) {
        for (int j = i; j <= n; j++) {
            for (int k = i; k <= j; k++) {
                dp[i][j] = max(dp[i][j], a[i - 1] * a[k] * a[j + 1] + dp[i][k - 1] + dp[k + 1][j]);
            }
        }
    }
    return dp[1][n];
}
