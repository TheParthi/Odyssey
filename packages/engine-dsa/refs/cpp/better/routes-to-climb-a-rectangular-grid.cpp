int solve(vector<string>& grid, int d) {
    const long long MOD = 1000000007;
    int n = grid.size(), m = grid[0].size();
    long long sq = (long long)d * d - 1;
    int up = (int)sqrtl((long double)sq);
    while ((long long)(up + 1) * (up + 1) <= sq) up++;
    while (up > 0 && (long long)up * up > sq) up--;
    vector<long long> fresh(m), any(m);
    for (int c = 0; c < m; c++) fresh[c] = grid[n - 1][c] == '.' ? 1 : 0;
    for (int r = n - 1; r >= 0; r--) {
        any.assign(m, 0);
        for (int c = 0; c < m; c++) {
            long long ways = fresh[c];
            for (int c2 = max(0, c - d); c2 <= min(m - 1, c + d); c2++)
                if (c2 != c && grid[r][c] == '.') ways = (ways + fresh[c2]) % MOD;
            any[c] = ways;
        }
        if (r > 0) {
            vector<long long> next(m);
            for (int c = 0; c < m; c++) {
                long long ways = 0;
                for (int c2 = max(0, c - up); c2 <= min(m - 1, c + up); c2++) ways = (ways + any[c2]) % MOD;
                next[c] = grid[r - 1][c] == '.' ? ways : 0;
            }
            fresh = next;
        }
    }
    long long total = 0;
    for (int c = 0; c < m; c++) total = (total + any[c]) % MOD;
    return (int)total;
}
