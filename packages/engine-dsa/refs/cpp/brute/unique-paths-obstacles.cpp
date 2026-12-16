static int countPaths(const vector<vector<int>>& grid, int r, int c) {
    if (r < 0 || c < 0 || grid[r][c] == 1) return 0;
    if (r == 0 && c == 0) return 1;
    return countPaths(grid, r - 1, c) + countPaths(grid, r, c - 1);
}

int solve(vector<vector<int>>& grid) {
    return countPaths(grid, grid.size() - 1, grid[0].size() - 1);
}
