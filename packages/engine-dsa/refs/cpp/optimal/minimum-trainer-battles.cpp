int solve(vector<string>& grid) {
    int R = grid.size(), C = grid[0].size();
    vector<vector<int>> dist(R, vector<int>(C, -1));
    queue<pair<int, int>> q;
    for (int i = 0; i < R; i++) for (int j = 0; j < C; j++)
        if (grid[i][j] == 'E') { dist[i][j] = 0; q.push({i, j}); }
    int dr[4] = {1, -1, 0, 0}, dc[4] = {0, 0, 1, -1};
    while (!q.empty()) {
        auto [r, c] = q.front(); q.pop();
        for (int t = 0; t < 4; t++) {
            int nr = r + dr[t], nc = c + dc[t];
            if (nr >= 0 && nr < R && nc >= 0 && nc < C && grid[nr][nc] != 'T' && dist[nr][nc] == -1) {
                dist[nr][nc] = dist[r][c] + 1;
                q.push({nr, nc});
            }
        }
    }
    int you = -1;
    for (int i = 0; i < R; i++) for (int j = 0; j < C; j++) if (grid[i][j] == 'S') you = dist[i][j];
    int battles = 0;
    for (int i = 0; i < R; i++) for (int j = 0; j < C; j++) {
        char ch = grid[i][j];
        if (ch >= '1' && ch <= '9' && dist[i][j] != -1 && dist[i][j] <= you) battles += ch - '0';
    }
    return battles;
}
