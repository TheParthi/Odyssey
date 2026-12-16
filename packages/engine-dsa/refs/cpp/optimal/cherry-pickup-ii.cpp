int solve(vector<vector<int>>& grid) {
    int cols = grid[0].size();
    vector<vector<int>> below;
    for (int r = (int)grid.size() - 1; r >= 0; r--) {
        vector<vector<int>> layer(cols, vector<int>(cols));
        for (int a = 0; a < cols; a++) {
            for (int b = 0; b < cols; b++) {
                int most = 0;
                if (!below.empty()) {
                    most = INT_MIN;
                    for (int da = -1; da <= 1; da++)
                        for (int db = -1; db <= 1; db++) {
                            int na = a + da, nb = b + db;
                            if (na >= 0 && na < cols && nb >= 0 && nb < cols) most = max(most, below[na][nb]);
                        }
                }
                int here = a == b ? grid[r][a] : grid[r][a] + grid[r][b];
                layer[a][b] = here + most;
            }
        }
        below = layer;
    }
    return below[0][cols - 1];
}
