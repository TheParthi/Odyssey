int solve(vector<vector<string>>& grid) {
    int rows = grid.size();
    int sr = -1, sc = -1;
    for (int r = 0; r < rows && sr < 0; r++)
        for (int c = 0; c < (int)grid[r].size(); c++)
            if (grid[r][c] == "S") { sr = r; sc = c; break; }
    vector<vector<int>> dist(rows);
    for (int r = 0; r < rows; r++) dist[r].assign(grid[r].size(), -1);
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    deque<pair<int, int>> q = {{sr, sc}};
    dist[sr][sc] = 0;
    while (!q.empty()) {
        auto [r, c] = q.front(); q.pop_front();
        if (grid[r][c] == "T") return dist[r][c];
        for (auto& d : dirs) {
            int nr = r + d[0], nc = c + d[1];
            if (nr < 0 || nr >= rows || nc < 0 || nc >= (int)grid[nr].size()) continue;
            if (grid[nr][nc] == "#" || dist[nr][nc] != -1) continue;
            dist[nr][nc] = dist[r][c] + 1;
            q.push_back({nr, nc});
        }
    }
    return -1;
}
