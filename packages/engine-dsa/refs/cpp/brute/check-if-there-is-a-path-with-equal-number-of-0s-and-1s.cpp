static bool walkBal(vector<vector<int>>& grid, int r, int c, int bal) {
    int m = grid.size(), n = grid[0].size();
    int now = bal + (grid[r][c] == 1 ? 1 : -1);
    if (r == m - 1 && c == n - 1) return now == 0;
    bool found = false;
    if (r + 1 < m) found = walkBal(grid, r + 1, c, now);
    if (!found && c + 1 < n) found = walkBal(grid, r, c + 1, now);
    return found;
}

bool solve(vector<vector<int>>& grid) {
    return walkBal(grid, 0, 0, 0);
}
