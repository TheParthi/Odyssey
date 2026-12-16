int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    int dirs[8][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}, {1, 1}, {1, -1}, {-1, 1}, {-1, -1}};
    vector<vector<int>> label(rows, vector<int>(cols));
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) label[r][c] = grid[r][c] == 1 ? r * cols + c : -1;
    bool changed = true;
    while (changed) {
        changed = false;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (label[r][c] == -1) continue;
                for (auto& d : dirs) {
                    int y = r + d[0], x = c + d[1];
                    if (y >= 0 && y < rows && x >= 0 && x < cols && label[y][x] != -1 && label[y][x] < label[r][c]) {
                        label[r][c] = label[y][x];
                        changed = true;
                    }
                }
            }
        }
    }
    int islands = 0;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) if (label[r][c] == r * cols + c) islands++;
    return islands;
}
