int solve(vector<vector<int>>& grid) {
    int n = grid.size(), m = grid[0].size(), side = 0;
    vector<vector<int>> dp(n, vector<int>(m, 0));
    for (int r = 0; r < n; r++) for (int c = 0; c < m; c++) {
        if (grid[r][c] == 1) {
            dp[r][c] = (r == 0 || c == 0) ? 1 : 1 + min({dp[r - 1][c], dp[r][c - 1], dp[r - 1][c - 1]});
            side = max(side, dp[r][c]);
        }
    }
    return side * side;
}
