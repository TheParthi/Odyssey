int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<vector<int>> g(grid);
    int minutes = 0;
    while (true) {
        vector<vector<int>> next(g);
        bool changed = false;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (g[r][c] != 1) continue;
                for (auto& d : dirs) {
                    int y = r + d[0], x = c + d[1];
                    if (y >= 0 && y < rows && x >= 0 && x < cols && g[y][x] == 2) {
                        next[r][c] = 2;
                        changed = true;
                    }
                }
            }
        }
        if (!changed) break;
        g = next;
        minutes++;
    }
    for (auto& row : g) for (int v : row) if (v == 1) return -1;
    return minutes;
}
