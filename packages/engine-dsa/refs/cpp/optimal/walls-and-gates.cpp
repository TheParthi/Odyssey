vector<vector<int>> solve(vector<vector<int>>& rooms) {
    int rows = rooms.size(), cols = rooms[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    deque<pair<int, int>> q;
    for (int i = 0; i < rows; i++) for (int j = 0; j < cols; j++) if (rooms[i][j] == 0) q.push_back({i, j});
    while (!q.empty()) {
        auto [r, c] = q.front(); q.pop_front();
        for (auto& d : dirs) {
            int nr = r + d[0], nc = c + d[1];
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || rooms[nr][nc] != 99) continue;
            rooms[nr][nc] = rooms[r][c] + 1;
            q.push_back({nr, nc});
        }
    }
    return rooms;
}
