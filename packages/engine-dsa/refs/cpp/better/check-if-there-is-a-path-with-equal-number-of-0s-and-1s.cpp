static bool walkMemo(vector<vector<int>>& grid, vector<vector<vector<char>>>& memo, int off, int r, int c, int bal) {
    int m = grid.size(), n = grid[0].size();
    int now = bal + (grid[r][c] == 1 ? 1 : -1);
    if (r == m - 1 && c == n - 1) return now == 0;
    char& slot = memo[r][c][now + off];
    if (slot != 0) return slot == 1;
    bool found = false;
    if (r + 1 < m) found = walkMemo(grid, memo, off, r + 1, c, now);
    if (!found && c + 1 < n) found = walkMemo(grid, memo, off, r, c + 1, now);
    memo[r][c][now + off] = found ? 1 : 2;
    return found;
}

bool solve(vector<vector<int>>& grid) {
    int m = grid.size(), n = grid[0].size();
    int off = m + n;
    vector<vector<vector<char>>> memo(m, vector<vector<char>>(n, vector<char>(2 * off + 1, 0)));
    return walkMemo(grid, memo, off, 0, 0, 0);
}
