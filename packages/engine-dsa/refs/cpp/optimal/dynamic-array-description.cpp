int solve(int n, int m, vector<int>& arr) {
    const long long MOD = 1000000007LL;
    vector<long long> dp(m + 2, 0);
    for (int v = 1; v <= m; v++) if (arr[0] == 0 || arr[0] == v) dp[v] = 1;
    for (int i = 1; i < n; i++) {
        vector<long long> next(m + 2, 0);
        for (int v = 1; v <= m; v++) {
            if (arr[i] != 0 && arr[i] != v) continue;
            next[v] = (dp[v - 1] + dp[v] + dp[v + 1]) % MOD;
        }
        dp = next;
    }
    long long total = 0;
    for (int v = 1; v <= m; v++) total = (total + dp[v]) % MOD;
    return (int)total;
}
