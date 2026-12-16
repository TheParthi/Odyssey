int solve(vector<vector<int>>& grid) {
    vector<int> rows, cols;
    for (size_t r = 0; r < grid.size(); r++) {
        for (size_t c = 0; c < grid[0].size(); c++) {
            if (grid[r][c] == 1) {
                rows.push_back((int)r);
                cols.push_back((int)c);
            }
        }
    }
    int bestRow = -1;
    for (size_t r = 0; r < grid.size(); r++) {
        int cost = 0;
        for (int x : rows) cost += abs(x - (int)r);
        if (bestRow == -1 || cost < bestRow) bestRow = cost;
    }
    int bestCol = -1;
    for (size_t c = 0; c < grid[0].size(); c++) {
        int cost = 0;
        for (int y : cols) cost += abs(y - (int)c);
        if (bestCol == -1 || cost < bestCol) bestCol = cost;
    }
    return bestRow + bestCol;
}
