static bool spgWalk(vector<vector<int>>& g, vector<vector<bool>>& seen, vector<vector<int>>& path, int r, int c, int next) {
    static const int MV[4][2] = {{-1, 0}, {0, -1}, {0, 1}, {1, 0}};
    int m = g.size(), n = g[0].size();
    int v = g[r][c];
    if (v != 0 && v != next) return false;
    seen[r][c] = true;
    path.push_back({r, c});
    int want = v == 0 ? next : next + 1;
    if ((int)path.size() == m * n) return true;
    for (auto& d : MV) {
        int nr = r + d[0], nc = c + d[1];
        if (nr < 0 || nr >= m || nc < 0 || nc >= n || seen[nr][nc]) continue;
        if (spgWalk(g, seen, path, nr, nc, want)) return true;
    }
    seen[r][c] = false;
    path.pop_back();
    return false;
}
vector<vector<int>> solve(vector<vector<int>>& grid) {
    int m = grid.size(), n = grid[0].size();
    vector<vector<bool>> seen(m, vector<bool>(n, false));
    vector<vector<int>> path;
    for (int r = 0; r < m; r++) for (int c = 0; c < n; c++) if (spgWalk(grid, seen, path, r, c, 1)) return path;
    return {};
}
