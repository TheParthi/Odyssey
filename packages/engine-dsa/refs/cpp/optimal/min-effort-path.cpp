int solve(vector<vector<int>>& heights) {
    int rows = heights.size(), cols = heights[0].size(), total = rows * cols;
    vector<int> effort(total, INT_MAX);
    vector<bool> done(total, false);
    effort[0] = 0;
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    while (true) {
        int best = -1;
        for (int i = 0; i < total; i++) {
            if (!done[i] && (best == -1 || effort[i] < effort[best])) best = i;
        }
        int r = best / cols, c = best % cols;
        if (best == total - 1) return effort[best];
        done[best] = true;
        for (auto& d : dirs) {
            int y = r + d[0], x = c + d[1];
            if (y < 0 || y >= rows || x < 0 || x >= cols || done[y * cols + x]) continue;
            int e = max(effort[best], abs(heights[y][x] - heights[r][c]));
            if (e < effort[y * cols + x]) effort[y * cols + x] = e;
        }
    }
}
