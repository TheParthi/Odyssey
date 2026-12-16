static vector<pair<int, int>> floodCells(vector<string>& grid, int n, int sr, int sc) {
    vector<pair<int, int>> cells = {{sr, sc}};
    vector<vector<bool>> seen(n, vector<bool>(n, false));
    seen[sr][sc] = true;
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    for (size_t q = 0; q < cells.size(); q++) {
        auto [r, c] = cells[q];
        for (auto& d : dirs) {
            int nr = r + d[0], nc = c + d[1];
            if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] == '0' && !seen[nr][nc]) {
                seen[nr][nc] = true;
                cells.push_back({nr, nc});
            }
        }
    }
    return cells;
}

int solve(vector<string>& grid, int r1, int c1, int r2, int c2) {
    int n = grid.size();
    int best = 2 * n * n;
    auto from = floodCells(grid, n, r1 - 1, c1 - 1);
    auto to = floodCells(grid, n, r2 - 1, c2 - 1);
    vector<vector<int>> near(n, vector<int>(n, n));
    for (auto& t : to) near[t.first][t.second] = 0;
    for (int r = 0; r < n; r++) {
        for (int c = 1; c < n; c++) near[r][c] = min(near[r][c], near[r][c - 1] + 1);
        for (int c = n - 2; c >= 0; c--) near[r][c] = min(near[r][c], near[r][c + 1] + 1);
    }
    for (auto& f : from)
        for (int nr = 0; nr < n; nr++)
            if (near[nr][f.second] < n)
                best = min(best, (f.first - nr) * (f.first - nr) + near[nr][f.second] * near[nr][f.second]);
    return best;
}
