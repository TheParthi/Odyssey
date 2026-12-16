int solve(vector<vector<string>>& grid) {
    int m = grid.size(), n = grid[0].size();
    int best = 0;
    for (int i = 0; i < m; i++)
        for (int j = 0; j < n; j++) {
            if (grid[i][j] != "0") continue;
            int kills = 0;
            for (int r = i - 1; r >= 0 && grid[r][j] != "W"; r--) if (grid[r][j] == "E") kills++;
            for (int r = i + 1; r < m && grid[r][j] != "W"; r++) if (grid[r][j] == "E") kills++;
            for (int c = j - 1; c >= 0 && grid[i][c] != "W"; c--) if (grid[i][c] == "E") kills++;
            for (int c = j + 1; c < n && grid[i][c] != "W"; c++) if (grid[i][c] == "E") kills++;
            best = max(best, kills);
        }
    return best;
}
