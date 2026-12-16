int solve(vector<vector<int>>& grid) {
    int m = grid.size(), n = grid[0].size();
    vector<long long> row(n, LLONG_MAX / 4);
    row[0] = 0;
    for (int r = 0; r < m; r++) {
        row[0] += grid[r][0];
        for (int c = 1; c < n; c++) row[c] = min(row[c], row[c - 1]) + grid[r][c];
    }
    return (int)row[n - 1];
}
