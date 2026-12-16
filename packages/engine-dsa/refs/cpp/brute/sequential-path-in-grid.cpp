vector<vector<int>> solve(vector<vector<int>>& grid) {
    int m = grid.size(), n = grid[0].size(), k = 0;
    for (auto& row : grid) for (int x : row) if (x != 0) k++;
    vector<vector<bool>> seen(m, vector<bool>(n, false));
    vector<vector<int>> path;
    const int moves[4][2] = {{-1, 0}, {0, -1}, {0, 1}, {1, 0}};
    function<bool(int, int)> walk = [&](int r, int c) -> bool {
        seen[r][c] = true;
        path.push_back({r, c});
        if ((int)path.size() == m * n) {
            vector<int> order;
            for (auto& p : path) if (grid[p[0]][p[1]] != 0) order.push_back(grid[p[0]][p[1]]);
            bool ok = (int)order.size() == k;
            for (size_t i = 0; i < order.size(); i++) if (order[i] != (int)i + 1) ok = false;
            if (ok) return true;
        } else {
            for (auto& d : moves) {
                int nr = r + d[0], nc = c + d[1];
                if (nr < 0 || nr >= m || nc < 0 || nc >= n || seen[nr][nc]) continue;
                if (walk(nr, nc)) return true;
            }
        }
        seen[r][c] = false;
        path.pop_back();
        return false;
    };
    for (int r = 0; r < m; r++) for (int c = 0; c < n; c++) if (walk(r, c)) return path;
    return {};
}
