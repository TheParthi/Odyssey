bool solve(vector<vector<int>>& grid) {
    int m = grid.size(), n = grid[0].size();
    for (int mask = 0; mask < (1 << n); mask++) {
        bool good = true;
        for (int r = 0; r < m && good; r++) {
            int first = grid[r][0] ^ (mask & 1);
            for (int c = 1; c < n; c++) if ((grid[r][c] ^ ((mask >> c) & 1)) != first) good = false;
        }
        if (good) return true;
    }
    return false;
}
