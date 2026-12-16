int solve(int n, vector<vector<int>>& mines) {
    vector<char> blocked(n * n, 0);
    for (auto& m : mines) blocked[m[0] * n + m[1]] = 1;
    vector<vector<int>> dp(n, vector<int>(n, n));
    for (int i = 0; i < n; i++) {
        int left = 0, right = 0, up = 0, down = 0;
        for (int j = 0; j < n; j++) {
            left = blocked[i * n + j] ? 0 : left + 1;
            dp[i][j] = min(dp[i][j], left);
            right = blocked[i * n + n - 1 - j] ? 0 : right + 1;
            dp[i][n - 1 - j] = min(dp[i][n - 1 - j], right);
            up = blocked[j * n + i] ? 0 : up + 1;
            dp[j][i] = min(dp[j][i], up);
            down = blocked[(n - 1 - j) * n + i] ? 0 : down + 1;
            dp[n - 1 - j][i] = min(dp[n - 1 - j][i], down);
        }
    }
    int best = 0;
    for (auto& row : dp) for (int v : row) best = max(best, v);
    return best;
}
