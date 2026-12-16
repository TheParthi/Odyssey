static int cherryPick(const vector<vector<int>>& grid, vector<vector<vector<int>>>& memo, int r, int a, int b) {
    int cols = grid[0].size();
    if (a < 0 || a >= cols || b < 0 || b >= cols) return INT_MIN;
    if (memo[r][a][b] != -1) return memo[r][a][b];
    int here = a == b ? grid[r][a] : grid[r][a] + grid[r][b];
    if (r == (int)grid.size() - 1) return memo[r][a][b] = here;
    int most = INT_MIN;
    for (int da = -1; da <= 1; da++)
        for (int db = -1; db <= 1; db++) most = max(most, cherryPick(grid, memo, r + 1, a + da, b + db));
    return memo[r][a][b] = here + most;
}

int solve(vector<vector<int>>& grid) {
    int cols = grid[0].size();
    vector<vector<vector<int>>> memo(grid.size(), vector<vector<int>>(cols, vector<int>(cols, -1)));
    return cherryPick(grid, memo, 0, 0, cols - 1);
}
