int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    vector<vector<int>> next;
    for (int r = rows - 1; r >= 0; r--) {
        vector<vector<int>> cur(cols, vector<int>(cols, 0));
        for (int a = 0; a < cols; a++)
            for (int b = 0; b < cols; b++) {
                int best = 0;
                if (r < rows - 1)
                    for (int da = max(-1, -a); da <= min(1, cols - 1 - a); da++)
                        for (int db = max(-1, -b); db <= min(1, cols - 1 - b); db++)
                            best = max(best, next[a + da][b + db]);
                cur[a][b] = (a == b ? grid[r][a] : grid[r][a] + grid[r][b]) + best;
            }
        next = cur;
    }
    return next[0][cols - 1];
}
