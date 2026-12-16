int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    vector<vector<int>> reach(rows, vector<int>(cols, 0)), sum(rows, vector<int>(cols, 0));
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    int total = 0;
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] != 1) continue;
            total++;
            vector<vector<bool>> seen(rows, vector<bool>(cols, false));
            seen[r][c] = true;
            deque<array<int, 3>> q;
            q.push_back({r, c, 0});
            while (!q.empty()) {
                auto cell = q.front();
                q.pop_front();
                for (auto& d : dirs) {
                    int y = cell[0] + d[0], x = cell[1] + d[1];
                    if (y >= 0 && y < rows && x >= 0 && x < cols && !seen[y][x] && grid[y][x] == 0) {
                        seen[y][x] = true;
                        reach[y][x]++;
                        sum[y][x] += cell[2] + 1;
                        q.push_back({y, x, cell[2] + 1});
                    }
                }
            }
        }
    }
    int best = -1;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            if (grid[r][c] == 0 && reach[r][c] == total && (best == -1 || sum[r][c] < best)) best = sum[r][c];
    return best;
}
