int solve(vector<vector<int>>& grid, vector<int>& source, vector<int>& destination) {
    int rows = grid.size(), cols = grid[0].size();
    vector<vector<int>> dist(rows, vector<int>(cols, -1));
    dist[source[0]][source[1]] = 0;
    queue<pair<int, int>> q;
    q.push({source[0], source[1]});
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    while (!q.empty()) {
        auto [r, c] = q.front(); q.pop();
        if (r == destination[0] && c == destination[1]) return dist[r][c];
        for (auto& d : dirs) {
            int y = r + d[0], x = c + d[1];
            if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
            if (grid[y][x] == 0 || dist[y][x] != -1) continue;
            dist[y][x] = dist[r][c] + 1;
            q.push({y, x});
        }
    }
    return -1;
}
