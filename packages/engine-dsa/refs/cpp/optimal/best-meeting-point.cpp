int solve(vector<vector<int>>& grid) {
    vector<int> rows, cols;
    int R = grid.size(), Cn = grid[0].size();
    for (int r = 0; r < R; r++) for (int c = 0; c < Cn; c++) if (grid[r][c] == 1) rows.push_back(r);
    for (int c = 0; c < Cn; c++) for (int r = 0; r < R; r++) if (grid[r][c] == 1) cols.push_back(c);
    int midRow = rows[rows.size() >> 1], midCol = cols[cols.size() >> 1];
    int total = 0;
    for (size_t k = 0; k < rows.size(); k++) total += abs(rows[k] - midRow) + abs(cols[k] - midCol);
    return total;
}
