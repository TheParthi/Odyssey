vector<vector<int>> solve(vector<vector<int>>& heights) {
    int rows = heights.size(), cols = heights[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<vector<vector<bool>>> reach;
    for (int ocean = 0; ocean < 2; ocean++) {
        vector<vector<bool>> seen(rows, vector<bool>(cols, false));
        vector<pair<int, int>> q;
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++)
                if (ocean == 0 ? (r == 0 || c == 0) : (r == rows - 1 || c == cols - 1)) {
                    seen[r][c] = true;
                    q.push_back({r, c});
                }
        size_t head = 0;
        while (head < q.size()) {
            auto [r, c] = q[head];
            head++;
            for (auto& d : dirs) {
                int nr = r + d[0], nc = c + d[1];
                if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && !seen[nr][nc] && heights[nr][nc] >= heights[r][c]) {
                    seen[nr][nc] = true;
                    q.push_back({nr, nc});
                }
            }
        }
        reach.push_back(seen);
    }
    vector<vector<int>> both;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            if (reach[0][r][c] && reach[1][r][c]) both.push_back({r, c});
    return both;
}
