int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    vector<vector<int>> g = grid;
    vector<pair<int, int>> q;
    int fresh = 0;
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            if (g[r][c] == 2) q.push_back({r, c});
            else if (g[r][c] == 1) fresh++;
        }
    }
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    int minutes = 0;
    while (!q.empty() && fresh > 0) {
        vector<pair<int, int>> next;
        for (auto [r, c] : q) {
            for (auto& d : dirs) {
                int y = r + d[0], x = c + d[1];
                if (y >= 0 && y < rows && x >= 0 && x < cols && g[y][x] == 1) {
                    g[y][x] = 2;
                    fresh--;
                    next.push_back({y, x});
                }
            }
        }
        q = next;
        minutes++;
    }
    return fresh == 0 ? minutes : -1;
}
