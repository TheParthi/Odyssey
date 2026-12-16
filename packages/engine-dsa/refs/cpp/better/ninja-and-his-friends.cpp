static int collectNFM(vector<vector<int>>& g, int r, int a, int b, vector<int>& memo) {
    int rows = g.size(), cols = g[0].size();
    if (a < 0 || a >= cols || b < 0 || b >= cols) return -1;
    int key = (r * cols + a) * cols + b;
    if (memo[key] != -1) return memo[key];
    int best = 0;
    if (r < rows - 1) for (int da = -1; da <= 1; da++) for (int db = -1; db <= 1; db++) best = max(best, collectNFM(g, r + 1, a + da, b + db, memo));
    return memo[key] = (a == b ? g[r][a] : g[r][a] + g[r][b]) + best;
}

int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    vector<int> memo(rows * cols * cols, -1);
    return collectNFM(grid, 0, 0, cols - 1, memo);
}
