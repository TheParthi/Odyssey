int gridPaths(int r, int c, int n, const vector<string>& grid) {
    if (r >= n || c >= n) return 0;
    if (grid[r][c] == '*') return 0;
    if (r == n - 1 && c == n - 1) return 1;
    return (gridPaths(r + 1, c, n, grid) + gridPaths(r, c + 1, n, grid)) % 1000000007;
}

int solve(int n, vector<string>& grid) {
    return gridPaths(0, 0, n, grid);
}
