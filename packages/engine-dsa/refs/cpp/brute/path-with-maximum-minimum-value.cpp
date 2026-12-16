int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    int cap = min(grid[0][0], grid[rows - 1][cols - 1]);
    set<int> vs;
    for (auto& row : grid) for (int v : row) if (v <= cap) vs.insert(v);
    for (auto it = vs.rbegin(); it != vs.rend(); ++it) {
        int t = *it;
        vector<vector<bool>> seen(rows, vector<bool>(cols, false));
        seen[0][0] = true;
        deque<pair<int, int>> queue{{0, 0}};
        while (!queue.empty()) {
            auto cur = queue.front(); queue.pop_front();
            for (auto& d : dirs) {
                int nr = cur.first + d[0], nc = cur.second + d[1];
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !seen[nr][nc] && grid[nr][nc] >= t) {
                    seen[nr][nc] = true;
                    queue.push_back({nr, nc});
                }
            }
        }
        if (seen[rows - 1][cols - 1]) return t;
    }
    return -1;
}
