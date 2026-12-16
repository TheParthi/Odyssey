int solve(int n, int r) {
    const long long MOD = 1000000007LL;
    vector<vector<long long>> P(n + 1, vector<long long>(r + 1, 0));
    for (int i = 0; i <= n; i++) {
        P[i][0] = 1;
        for (int j = 1; j <= min(i, r); j++) P[i][j] = (P[i - 1][j] + j * P[i - 1][j - 1]) % MOD;
    }
    return (int)P[n][r];
}
