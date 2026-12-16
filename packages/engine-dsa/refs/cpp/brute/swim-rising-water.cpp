int solve(vector<vector<int>>& grid) {
    int n = grid.size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    for (int t = max(grid[0][0], grid[n - 1][n - 1]); ; t++) {
        vector<vector<bool>> seen(n, vector<bool>(n, false));
        seen[0][0] = true;
        queue<pair<int, int>> q;
        q.push({0, 0});
        while (!q.empty()) {
            auto [r, c] = q.front();
            q.pop();
            if (r == n - 1 && c == n - 1) return t;
            for (auto& d : dirs) {
                int y = r + d[0], x = c + d[1];
                if (y >= 0 && y < n && x >= 0 && x < n && !seen[y][x] && grid[y][x] <= t) {
                    seen[y][x] = true;
                    q.push({y, x});
                }
            }
        }
    }
}
