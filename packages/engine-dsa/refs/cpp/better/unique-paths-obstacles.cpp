static int countPaths(const vector<vector<int>>& grid, vector<vector<int>>& memo, int r, int c) {
    if (r < 0 || c < 0 || grid[r][c] == 1) return 0;
    if (r == 0 && c == 0) return 1;
    if (memo[r][c] != -1) return memo[r][c];
    return memo[r][c] = countPaths(grid, memo, r - 1, c) + countPaths(grid, memo, r, c - 1);
}

int solve(vector<vector<int>>& grid) {
    vector<vector<int>> memo(grid.size(), vector<int>(grid[0].size(), -1));
    return countPaths(grid, memo, grid.size() - 1, grid[0].size() - 1);
}
