static int routeWalk(vector<string>& grid, int d, int r, int c, bool side) {
    const int MOD = 1000000007;
    int m = grid[0].size();
    int ways = r == 0 ? 1 : 0;
    for (int nc = 0; nc < m; nc++) {
        long long dc = nc - c;
        if (!side && nc != c && grid[r][nc] == '.' && dc * dc <= (long long)d * d)
            ways = (ways + routeWalk(grid, d, r, nc, true)) % MOD;
        if (r > 0 && grid[r - 1][nc] == '.' && dc * dc + 1 <= (long long)d * d)
            ways = (ways + routeWalk(grid, d, r - 1, nc, false)) % MOD;
    }
    return ways;
}

int solve(vector<string>& grid, int d) {
    const int MOD = 1000000007;
    int n = grid.size(), m = grid[0].size();
    int total = 0;
    for (int c = 0; c < m; c++)
        if (grid[n - 1][c] == '.') total = (total + routeWalk(grid, d, n - 1, c, false)) % MOD;
    return total;
}
