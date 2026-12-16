int solve(int n, vector<string>& grid) {
    const int MOD = 1000000007;
    vector<vector<int>> dp(n, vector<int>(n, 0));
    for (int r = 0; r < n; r++) {
        for (int c = 0; c < n; c++) {
            if (grid[r][c] == '*') dp[r][c] = 0;
            else if (r == 0 && c == 0) dp[r][c] = 1;
            else {
                int up = r > 0 ? dp[r - 1][c] : 0;
                int left = c > 0 ? dp[r][c - 1] : 0;
                dp[r][c] = (up + left) % MOD;
            }
        }
    }
    return dp[n - 1][n - 1];
}
