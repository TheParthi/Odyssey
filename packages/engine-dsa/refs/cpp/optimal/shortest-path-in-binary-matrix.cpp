int solve(vector<vector<int>>& grid) {
    int n = grid.size();
    if (grid[0][0] == 1 || grid[n - 1][n - 1] == 1) return -1;
    int dirs[8][2] = {{-1, -1}, {-1, 0}, {-1, 1}, {0, -1}, {0, 1}, {1, -1}, {1, 0}, {1, 1}};
    vector<vector<int>> dist(n, vector<int>(n, 0));
    dist[0][0] = 1;
    vector<pair<int, int>> q = {{0, 0}};
    size_t head = 0;
    while (head < q.size()) {
        auto [r, c] = q[head];
        head++;
        if (r == n - 1 && c == n - 1) return dist[r][c];
        for (auto& d : dirs) {
            int nr = r + d[0], nc = c + d[1];
            if (nr >= 0 && nc >= 0 && nr < n && nc < n && grid[nr][nc] == 0 && dist[nr][nc] == 0) {
                dist[nr][nc] = dist[r][c] + 1;
                q.push_back({nr, nc});
            }
        }
    }
    return -1;
}
