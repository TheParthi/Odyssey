int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    int total = 0;
    for (auto& row : grid) for (int v : row) if (v == 1) total++;
    long long best = -1;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] != 0) continue;
            vector<vector<bool>> seen(rows, vector<bool>(cols, false));
            seen[r][c] = true;
            vector<array<int, 3>> queue = {{r, c, 0}};
            int found = 0;
            long long sum = 0;
            for (size_t head = 0; head < queue.size(); head++) {
                auto cell = queue[head];
                for (auto& d : dirs) {
                    int y = cell[0] + d[0], x = cell[1] + d[1];
                    if (y >= 0 && y < rows && x >= 0 && x < cols && !seen[y][x] && grid[y][x] != 2) {
                        seen[y][x] = true;
                        if (grid[y][x] == 1) {
                            found++;
                            sum += cell[2] + 1;
                        } else {
                            queue.push_back({y, x, cell[2] + 1});
                        }
                    }
                }
            }
            if (found == total && (best == -1 || sum < best)) best = sum;
        }
    return (int)best;
}
