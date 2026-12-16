int solve(vector<string>& grid, int r1, int c1, int r2, int c2) {
    int n = grid.size();
    auto flood = [&](int sr, int sc) {
        vector<pair<int, int>> cells{{sr, sc}};
        vector<vector<bool>> seen(n, vector<bool>(n, false));
        seen[sr][sc] = true;
        for (size_t q = 0; q < cells.size(); q++) {
            int r = cells[q].first, c = cells[q].second;
            int nb[4][2] = {{r + 1, c}, {r - 1, c}, {r, c + 1}, {r, c - 1}};
            for (auto& p : nb) {
                int nr = p[0], nc = p[1];
                if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] == '0' && !seen[nr][nc]) {
                    seen[nr][nc] = true;
                    cells.push_back({nr, nc});
                }
            }
        }
        return cells;
    };
    int best = 2 * n * n;
    auto from = flood(r1 - 1, c1 - 1), to = flood(r2 - 1, c2 - 1);
    for (auto& a : from) for (auto& b : to) {
        int dr = a.first - b.first, dc = a.second - b.second;
        best = min(best, dr * dr + dc * dc);
    }
    return best;
}
