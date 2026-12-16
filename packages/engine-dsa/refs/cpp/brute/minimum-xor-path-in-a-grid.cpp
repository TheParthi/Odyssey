int solve(vector<vector<int>>& grid) {
    int m = grid.size(), n = grid[0].size();
    int best = INT_MAX;
    function<void(int, int, int)> walk = [&](int r, int c, int acc) {
        int x = acc ^ grid[r][c];
        if (r == m - 1 && c == n - 1) {
            best = min(best, x);
            return;
        }
        if (r + 1 < m) walk(r + 1, c, x);
        if (c + 1 < n) walk(r, c + 1, x);
    };
    walk(0, 0, 0);
    return best;
}
