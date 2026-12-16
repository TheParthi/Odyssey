int solve(vector<vector<int>>& heights) {
    int rows = heights.size(), cols = heights[0].size();
    int mx = INT_MIN, mn = INT_MAX;
    for (auto& row : heights) for (int v : row) { mx = max(mx, v); mn = min(mn, v); }
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    int lo = 0, hi = mx - mn;
    while (lo < hi) {
        int limit = (lo + hi) / 2;
        vector<vector<bool>> seen(rows, vector<bool>(cols, false));
        seen[0][0] = true;
        vector<pair<int, int>> q{{0, 0}};
        for (size_t head = 0; head < q.size(); head++) {
            auto [r, c] = q[head];
            for (auto& d : dirs) {
                int y = r + d[0], x = c + d[1];
                if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x]) continue;
                if (abs(heights[y][x] - heights[r][c]) > limit) continue;
                seen[y][x] = true;
                q.push_back({y, x});
            }
        }
        if (seen[rows - 1][cols - 1]) hi = limit;
        else lo = limit + 1;
    }
    return lo;
}
