int solve(vector<vector<int>>& grid) {
    int n = grid.size();
    int far = n * n + 1;
    int dirs[8][2] = {{-1, -1}, {-1, 0}, {-1, 1}, {0, -1}, {0, 1}, {1, -1}, {1, 0}, {1, 1}};
    vector<vector<int>> dist(n, vector<int>(n, far));
    if (grid[0][0] == 0) dist[0][0] = 1;
    bool changed = true;
    while (changed) {
        changed = false;
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                if (grid[r][c] == 1) continue;
                for (auto& d : dirs) {
                    int nr = r + d[0], nc = c + d[1];
                    int near = (nr >= 0 && nc >= 0 && nr < n && nc < n) ? dist[nr][nc] : far;
                    if (near + 1 < dist[r][c]) { dist[r][c] = near + 1; changed = true; }
                }
            }
        }
    }
    return dist[n - 1][n - 1] == far ? -1 : dist[n - 1][n - 1];
}
