int solve(vector<vector<int>>& grid, int k) {
    int m = grid.size(), n = grid[0].size();
    long long total = 0;
    for (int r1 = 0; r1 < m; r1++) {
        for (int c1 = 0; c1 < n; c1++) {
            int limit = n - c1;
            for (int r2 = r1; r2 < m; r2++) {
                const vector<int>& row = grid[r2];
                int w = 0;
                while (c1 + w < n && row[c1 + w] <= k && (w == 0 || row[c1 + w - 1] >= row[c1 + w])) w++;
                limit = min(limit, w);
                if (limit == 0) break;
                total += limit;
            }
        }
    }
    return (int)total;
}
