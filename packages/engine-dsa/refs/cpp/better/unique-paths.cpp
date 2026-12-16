static long long pathsMemo(vector<vector<long long>>& memo, int r, int c) {
    if (r == 0 || c == 0) return 1;
    if (memo[r][c] > 0) return memo[r][c];
    return memo[r][c] = pathsMemo(memo, r - 1, c) + pathsMemo(memo, r, c - 1);
}

int solve(int m, int n) {
    vector<vector<long long>> memo(m, vector<long long>(n, 0));
    return (int)pathsMemo(memo, m - 1, n - 1);
}
