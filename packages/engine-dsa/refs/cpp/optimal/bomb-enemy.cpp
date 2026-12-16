int solve(vector<vector<string>>& grid) {
    int m = grid.size(), n = grid[0].size();
    vector<int> colHits(n, 0);
    int rowHits = 0, best = 0;
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < n; j++) {
            if (j == 0 || grid[i][j - 1] == "W") {
                rowHits = 0;
                for (int k = j; k < n && grid[i][k] != "W"; k++) if (grid[i][k] == "E") rowHits++;
            }
            if (i == 0 || grid[i - 1][j] == "W") {
                colHits[j] = 0;
                for (int k = i; k < m && grid[k][j] != "W"; k++) if (grid[k][j] == "E") colHits[j]++;
            }
            if (grid[i][j] == "0") best = max(best, rowHits + colHits[j]);
        }
    }
    return best;
}
