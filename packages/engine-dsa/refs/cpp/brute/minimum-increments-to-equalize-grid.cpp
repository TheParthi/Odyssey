int solve(vector<vector<int>>& grid, int k) {
    int m = grid.size(), n = grid[0].size();
    int target = INT_MIN;
    for (auto& row : grid) for (int v : row) target = max(target, v);
    set<int> failed;
    while (true) {
        vector<vector<int>> cur = grid;
        int ops = 0, bad = -1;
        for (int r = 0; r <= m - k && bad < 0; r++) {
            for (int c = 0; c <= n - k && bad < 0; c++) {
                int x = target - cur[r][c];
                if (x < 0) {
                    bad = r * n + c;
                } else if (x > 0) {
                    ops += x;
                    for (int i = r; i < r + k; i++) {
                        for (int j = c; j < c + k; j++) cur[i][j] += x;
                    }
                }
            }
        }
        for (int r = 0; r < m && bad < 0; r++) {
            for (int c = 0; c < n && bad < 0; c++) {
                if (cur[r][c] != target) bad = r * n + c;
            }
        }
        if (bad < 0) return ops;
        int over = cur[bad / n][bad % n] - target;
        if (over < 0 || failed.count(bad)) return -1;
        failed.insert(bad);
        target += over;
    }
}
