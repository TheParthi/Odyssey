int solve(int n, int m, int k, vector<int>& source, vector<int>& dest) {
    const long long MOD = 1000000007LL;
    vector<vector<long long>> cur(n, vector<long long>(m, 0));
    cur[source[0] - 1][source[1] - 1] = 1;
    for (int step = 0; step < k; step++) {
        vector<long long> rowSum(n, 0), colSum(m, 0);
        for (int r = 0; r < n; r++) for (int c = 0; c < m; c++) { rowSum[r] = (rowSum[r] + cur[r][c]) % MOD; colSum[c] = (colSum[c] + cur[r][c]) % MOD; }
        vector<vector<long long>> next(n, vector<long long>(m, 0));
        for (int r = 0; r < n; r++) for (int c = 0; c < m; c++) next[r][c] = (rowSum[r] + colSum[c] + 2 * (MOD - cur[r][c])) % MOD;
        cur = next;
    }
    return (int)cur[dest[0] - 1][dest[1] - 1];
}
