int solve(vector<vector<int>>& grid) {
    int n = grid.size();
    vector<vector<bool>> seen(n, vector<bool>(n, false));
    long long all = 0, total = 0;
    for (auto& row : grid) for (int v : row) if (v != -1) all += v;
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    for (int sr = 0; sr < n; sr++) {
        for (int sc = 0; sc < n; sc++) {
            if (grid[sr][sc] == -1 || seen[sr][sc]) continue;
            seen[sr][sc] = true;
            vector<pair<int, int>> stack = {{sr, sc}};
            long long size = 0, sum = 0;
            while (!stack.empty()) {
                auto [r, c] = stack.back();
                stack.pop_back();
                size++;
                sum += grid[r][c];
                for (auto& d : dirs) {
                    int nr = r + d[0], nc = c + d[1];
                    if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] != -1 && !seen[nr][nc]) {
                        seen[nr][nc] = true;
                        stack.push_back({nr, nc});
                    }
                }
            }
            total += size * (all - sum);
        }
    }
    return (int)total;
}
