int solve(string& initial, string& target) {
    int m = initial.size(), n = target.size();
    vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));
    int best = 0;
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++)
            if (initial[i - 1] == target[j - 1]) {
                dp[i][j] = dp[i - 1][j - 1] + 1;
                best = max(best, dp[i][j]);
            }
    return m + n - 2 * best;
}
