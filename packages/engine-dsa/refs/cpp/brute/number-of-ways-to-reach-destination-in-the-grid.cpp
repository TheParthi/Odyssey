static long long walkRDB(int n, int m, vector<int>& dest, int r, int c, int left) {
    const long long MOD = 1000000007LL;
    if (left == 0) return r == dest[0] && c == dest[1] ? 1 : 0;
    long long ways = 0;
    for (int col = 1; col <= m; col++) if (col != c) ways = (ways + walkRDB(n, m, dest, r, col, left - 1)) % MOD;
    for (int row = 1; row <= n; row++) if (row != r) ways = (ways + walkRDB(n, m, dest, row, c, left - 1)) % MOD;
    return ways;
}

int solve(int n, int m, int k, vector<int>& source, vector<int>& dest) { return (int)walkRDB(n, m, dest, source[0], source[1], k); }
