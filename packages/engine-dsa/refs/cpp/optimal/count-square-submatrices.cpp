int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    vector<vector<int>> side(rows, vector<int>(cols, 0));
    int count = 0;
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] == 1) {
                if (r == 0 || c == 0) side[r][c] = 1;
                else side[r][c] = 1 + min({side[r - 1][c], side[r][c - 1], side[r - 1][c - 1]});
                count += side[r][c];
            }
        }
    }
    return count;
}
