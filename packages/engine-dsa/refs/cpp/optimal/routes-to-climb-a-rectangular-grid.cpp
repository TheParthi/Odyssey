int solve(vector<string>& grid, int d) {
    const long long MOD = 1000000007LL;
    int n = grid.size(), m = grid[0].size();
    long long sq = (long long)d * d - 1;
    long long up = (long long)sqrt((double)sq);
    while (up * up > sq) up--;
    while ((up + 1) * (up + 1) <= sq) up++;
    vector<long long> fresh(m), any(m), pre(m + 1);
    for (int c = 0; c < m; c++) fresh[c] = grid[n - 1][c] == '.' ? 1 : 0;
    for (int r = n - 1; r >= 0; r--) {
        pre[0] = 0;
        for (int c = 0; c < m; c++) pre[c + 1] = (pre[c] + fresh[c]) % MOD;
        for (int c = 0; c < m; c++) {
            int lo = (int)max(0LL, (long long)c - d), hi = (int)min((long long)m - 1, (long long)c + d);
            any[c] = grid[r][c] == '.' ? (pre[hi + 1] - pre[lo] + MOD) % MOD : 0;
        }
        if (r > 0) {
            for (int c = 0; c < m; c++) pre[c + 1] = (pre[c] + any[c]) % MOD;
            for (int c = 0; c < m; c++) {
                int lo = (int)max(0LL, c - up), hi = (int)min((long long)m - 1, c + up);
                fresh[c] = grid[r - 1][c] == '.' ? (pre[hi + 1] - pre[lo] + MOD) % MOD : 0;
            }
        }
    }
    long long total = 0;
    for (int c = 0; c < m; c++) total = (total + any[c]) % MOD;
    return (int)total;
}
