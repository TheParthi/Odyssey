int solve(vector<vector<string>>& grid) {
    int m = grid.size(), n = grid[0].size();
    vector<vector<int>> row(m, vector<int>(n, 0)), col(m, vector<int>(n, 0));
    int best = 0;
    for (int i = 0; i < m; i++)
        for (int j = 0; j < n; j++) {
            if (grid[i][j] == "W") continue;
            int e = grid[i][j] == "E" ? 1 : 0;
            row[i][j] = (j > 0 ? row[i][j - 1] : 0) + e;
            col[i][j] = (i > 0 ? col[i - 1][j] : 0) + e;
        }
    for (int i = m - 1; i >= 0; i--)
        for (int j = n - 1; j >= 0; j--) {
            if (grid[i][j] == "W") continue;
            if (j + 1 < n && grid[i][j + 1] != "W") row[i][j] = row[i][j + 1];
            if (i + 1 < m && grid[i + 1][j] != "W") col[i][j] = col[i + 1][j];
            if (grid[i][j] == "0") best = max(best, row[i][j] + col[i][j]);
        }
    return best;
}
