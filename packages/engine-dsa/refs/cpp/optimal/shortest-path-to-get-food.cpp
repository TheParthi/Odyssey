int solve(vector<vector<string>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    vector<vector<int>> dist(rows, vector<int>(cols, -1));
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    deque<pair<int, int>> q;
    for (int r = 0; r < rows && q.empty(); r++)
        for (int c = 0; c < cols; c++)
            if (grid[r][c] == "*") { q.push_back({r, c}); dist[r][c] = 0; break; }
    while (!q.empty()) {
        auto [r, c] = q.front(); q.pop_front();
        if (grid[r][c] == "#") return dist[r][c];
        for (auto& d : dirs) {
            int nr = r + d[0], nc = c + d[1];
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
            if (grid[nr][nc] == "X" || dist[nr][nc] != -1) continue;
            dist[nr][nc] = dist[r][c] + 1;
            q.push_back({nr, nc});
        }
    }
    return -1;
}
