int solve(vector<vector<int>>& grid) {
    int m = grid.size(), n = grid[0].size();
    vector<vector<unordered_set<int>>> can(m, vector<unordered_set<int>>(n));
    for (int r = 0; r < m; r++) {
        for (int c = 0; c < n; c++) {
            auto& here = can[r][c];
            if (r == 0 && c == 0) here.insert(grid[0][0]);
            if (r > 0) for (int v : can[r - 1][c]) here.insert(v ^ grid[r][c]);
            if (c > 0) for (int v : can[r][c - 1]) here.insert(v ^ grid[r][c]);
        }
    }
    int best = INT_MAX;
    for (int v : can[m - 1][n - 1]) best = min(best, v);
    return best;
}
