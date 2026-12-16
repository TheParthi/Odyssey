static int cherryPick(const vector<vector<int>>& grid, int r, int a, int b) {
    int cols = grid[0].size();
    if (a < 0 || a >= cols || b < 0 || b >= cols) return INT_MIN;
    int here = a == b ? grid[r][a] : grid[r][a] + grid[r][b];
    if (r == (int)grid.size() - 1) return here;
    int most = INT_MIN;
    for (int da = -1; da <= 1; da++)
        for (int db = -1; db <= 1; db++) most = max(most, cherryPick(grid, r + 1, a + da, b + db));
    return here + most;
}

int solve(vector<vector<int>>& grid) {
    return cherryPick(grid, 0, 0, grid[0].size() - 1);
}
