int solve(vector<vector<int>>& grid) {
    int n = grid.size();
    vector<vector<bool>> seen(n, vector<bool>(n, false));
    priority_queue<array<int, 3>, vector<array<int, 3>>, greater<array<int, 3>>> pq;
    pq.push({grid[0][0], 0, 0});
    seen[0][0] = true;
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    while (!pq.empty()) {
        auto [t, r, c] = pq.top(); pq.pop();
        if (r == n - 1 && c == n - 1) return t;
        for (auto& d : dirs) {
            int y = r + d[0], x = c + d[1];
            if (y >= 0 && y < n && x >= 0 && x < n && !seen[y][x]) {
                seen[y][x] = true;
                pq.push({max(t, grid[y][x]), y, x});
            }
        }
    }
    return -1;
}
