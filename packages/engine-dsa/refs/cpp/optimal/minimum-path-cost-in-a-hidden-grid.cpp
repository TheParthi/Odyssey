int solve(vector<vector<int>>& grid, vector<int>& start, vector<int>& target) {
    int R = grid.size(), C = grid[0].size();
    vector<vector<int>> dist(R, vector<int>(C, INT_MAX));
    dist[start[0]][start[1]] = 0;
    priority_queue<array<int, 3>, vector<array<int, 3>>, greater<array<int, 3>>> pq;
    pq.push({0, start[0], start[1]});
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    while (!pq.empty()) {
        auto [d, r, c] = pq.top();
        pq.pop();
        if (r == target[0] && c == target[1]) return d;
        if (d > dist[r][c]) continue;
        for (auto& dd : dirs) {
            int y = r + dd[0], x = c + dd[1];
            if (y < 0 || y >= R || x < 0 || x >= C || grid[y][x] == 0) continue;
            if (d + grid[y][x] < dist[y][x]) {
                dist[y][x] = d + grid[y][x];
                pq.push({dist[y][x], y, x});
            }
        }
    }
    return -1;
}
