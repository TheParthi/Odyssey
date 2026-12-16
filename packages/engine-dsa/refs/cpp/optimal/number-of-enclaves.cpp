int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    vector<vector<bool>> seen(rows, vector<bool>(cols, false));
    queue<pair<int, int>> q;
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            bool edge = r == 0 || c == 0 || r == rows - 1 || c == cols - 1;
            if (edge && grid[r][c] == 1) {
                seen[r][c] = true;
                q.push({r, c});
            }
        }
    }
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    while (!q.empty()) {
        auto [r, c] = q.front(); q.pop();
        for (auto& d : dirs) {
            int y = r + d[0], x = c + d[1];
            if (y >= 0 && y < rows && x >= 0 && x < cols && grid[y][x] == 1 && !seen[y][x]) {
                seen[y][x] = true;
                q.push({y, x});
            }
        }
    }
    int count = 0;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            if (grid[r][c] == 1 && !seen[r][c]) count++;
    return count;
}
