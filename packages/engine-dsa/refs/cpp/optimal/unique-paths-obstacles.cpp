int solve(vector<vector<int>>& grid) {
    int cols = grid[0].size();
    vector<int> row(cols, 0);
    row[0] = 1;
    for (auto& line : grid) {
        for (int c = 0; c < cols; c++) {
            if (line[c] == 1) row[c] = 0;
            else if (c > 0) row[c] += row[c - 1];
        }
    }
    return row[cols - 1];
}
