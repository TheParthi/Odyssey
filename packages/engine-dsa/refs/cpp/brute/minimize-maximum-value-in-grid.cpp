vector<vector<int>> solve(vector<vector<int>>& grid) {
    int m = grid.size(), n = grid[0].size();
    vector<vector<int>> out(m, vector<int>(n, 1));
    bool changed = true;
    while (changed) {
        changed = false;
        for (int r = 0; r < m; r++) {
            for (int c = 0; c < n; c++) {
                for (int k = 0; k < n; k++) {
                    if (grid[r][k] < grid[r][c] && out[r][k] + 1 > out[r][c]) {
                        out[r][c] = out[r][k] + 1;
                        changed = true;
                    }
                }
                for (int k = 0; k < m; k++) {
                    if (grid[k][c] < grid[r][c] && out[k][c] + 1 > out[r][c]) {
                        out[r][c] = out[k][c] + 1;
                        changed = true;
                    }
                }
            }
        }
    }
    return out;
}
