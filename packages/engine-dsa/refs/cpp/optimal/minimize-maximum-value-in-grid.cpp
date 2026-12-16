vector<vector<int>> solve(vector<vector<int>>& grid) {
    int m = grid.size(), n = grid[0].size();
    vector<array<int, 3>> cells;
    for (int r = 0; r < m; r++) for (int c = 0; c < n; c++) cells.push_back({grid[r][c], r, c});
    stable_sort(cells.begin(), cells.end(), [](const array<int, 3>& a, const array<int, 3>& b) { return a[0] < b[0]; });
    vector<int> rowTop(m, 0), colTop(n, 0);
    vector<vector<int>> out(m, vector<int>(n, 0));
    for (auto& cell : cells) {
        int r = cell[1], c = cell[2];
        int val = max(rowTop[r], colTop[c]) + 1;
        out[r][c] = val;
        rowTop[r] = val;
        colTop[c] = val;
    }
    return out;
}
