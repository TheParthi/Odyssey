int solve(vector<vector<int>>& grid, int k) {
    int m = grid.size(), n = grid[0].size();
    long long top = LLONG_MIN;
    for (auto& row : grid) for (int x : row) top = max(top, (long long)x);
    vector<vector<long long>> P(m + 1, vector<long long>(n + 1, 0));
    long long ops = 0, tiles = 0, low = LLONG_MAX, shift = 0;
    bool hasShift = false;
    for (int r = 0; r < m; r++) {
        for (int c = 0; c < n; c++) {
            int r1 = max(0, r - k + 1), c1 = max(0, c - k + 1);
            long long base = P[r][c + 1] + P[r + 1][c] - P[r][c];
            long long need = top - grid[r][c] - (base - P[r1][c + 1] - P[r + 1][c1] + P[r1][c1]);
            if (r <= m - k && c <= n - k) {
                P[r + 1][c + 1] = base + need;
                ops += need;
                if (r % k == 0 && c % k == 0) {
                    tiles++;
                    low = min(low, need);
                } else if (need < 0) {
                    return -1;
                }
            } else {
                P[r + 1][c + 1] = base;
                if (r < m - m % k && c < n - n % k) {
                    if (need != 0) return -1;
                } else if (!hasShift) {
                    shift = -need;
                    hasShift = true;
                } else if (shift != -need) {
                    return -1;
                }
            }
        }
    }
    if (!hasShift) shift = -low;
    if (low + shift < 0) return -1;
    return (int)(ops + shift * tiles);
}
