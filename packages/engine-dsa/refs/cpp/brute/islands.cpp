int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    vector<vector<int>> label(rows, vector<int>(cols));
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) label[r][c] = grid[r][c] == 1 ? r * cols + c : -1;
    int dy[] = {1, -1, 0, 0}, dx[] = {0, 0, 1, -1};
    bool changed = true;
    while (changed) {
        changed = false;
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++) {
                if (label[r][c] == -1) continue;
                for (int d = 0; d < 4; d++) {
                    int y = r + dy[d], x = c + dx[d];
                    if (y >= 0 && y < rows && x >= 0 && x < cols && label[y][x] != -1 && label[y][x] < label[r][c]) {
                        label[r][c] = label[y][x];
                        changed = true;
                    }
                }
            }
    }
    int islands = 0;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) if (label[r][c] == r * cols + c) islands++;
    return islands;
}
