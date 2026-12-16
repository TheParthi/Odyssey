vector<vector<int>> solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    vector<vector<int>> dist(rows, vector<int>(cols, -1));
    queue<pair<int, int>> q;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            if (grid[r][c] == 1) { dist[r][c] = 0; q.push({r, c}); }
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    while (!q.empty()) {
        auto [r, c] = q.front(); q.pop();
        for (auto& d : dirs) {
            int y = r + d[0], x = c + d[1];
            if (y >= 0 && y < rows && x >= 0 && x < cols && dist[y][x] == -1) {
                dist[y][x] = dist[r][c] + 1;
                q.push({y, x});
            }
        }
    }
    return dist;
}
