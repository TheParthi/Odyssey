int pathCost(vector<vector<int>>& grid, int r, int c) {
    if (r == 0 && c == 0) return grid[0][0];
    int best = INT_MAX;
    if (r > 0) best = min(best, pathCost(grid, r - 1, c));
    if (c > 0) best = min(best, pathCost(grid, r, c - 1));
    return best + grid[r][c];
}

int solve(vector<vector<int>>& grid) {
    return pathCost(grid, grid.size() - 1, grid[0].size() - 1);
}
