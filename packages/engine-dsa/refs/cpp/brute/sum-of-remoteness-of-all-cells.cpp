int solve(vector<vector<int>>& grid) {
    int n = grid.size();
    long long total = 0;
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    for (int sr = 0; sr < n; sr++)
        for (int sc = 0; sc < n; sc++) {
            if (grid[sr][sc] == -1) continue;
            vector<vector<bool>> seen(n, vector<bool>(n, false));
            seen[sr][sc] = true;
            vector<pair<int,int>> stack = {{sr, sc}};
            while (!stack.empty()) {
                auto p = stack.back();
                stack.pop_back();
                for (auto& d : dirs) {
                    int nr = p.first + d[0], nc = p.second + d[1];
                    if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] != -1 && !seen[nr][nc]) {
                        seen[nr][nc] = true;
                        stack.push_back({nr, nc});
                    }
                }
            }
            for (int x = 0; x < n; x++)
                for (int y = 0; y < n; y++)
                    if (grid[x][y] != -1 && !seen[x][y]) total += grid[x][y];
        }
    return (int)total;
}
