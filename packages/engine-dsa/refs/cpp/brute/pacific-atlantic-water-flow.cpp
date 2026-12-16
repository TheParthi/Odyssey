vector<vector<int>> solve(vector<vector<int>>& heights) {
    int rows = heights.size(), cols = heights[0].size();
    vector<vector<bool>> pac(rows, vector<bool>(cols)), atl(rows, vector<bool>(cols));
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            pac[r][c] = r == 0 || c == 0;
            atl[r][c] = r == rows - 1 || c == cols - 1;
        }
    }
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    bool changed = true;
    while (changed) {
        changed = false;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                for (auto& d : dirs) {
                    int nr = r + d[0], nc = c + d[1];
                    if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || heights[nr][nc] > heights[r][c]) continue;
                    if (pac[nr][nc] && !pac[r][c]) { pac[r][c] = true; changed = true; }
                    if (atl[nr][nc] && !atl[r][c]) { atl[r][c] = true; changed = true; }
                }
            }
        }
    }
    vector<vector<int>> both;
    for (int r = 0; r < rows; r++) for (int c = 0; c < cols; c++) if (pac[r][c] && atl[r][c]) both.push_back({r, c});
    return both;
}
