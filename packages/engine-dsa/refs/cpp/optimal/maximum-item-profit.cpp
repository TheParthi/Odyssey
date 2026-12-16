int solve(int n, int c0, int d0, vector<vector<int>>& specials) {
    vector<long long> dp(n + 1);
    for (int j = 0; j <= n; j++) dp[j] = (long long)(j / c0) * d0;
    for (auto& s : specials) {
        int most = s[0] / s[1], c = s[2], d = s[3];
        for (int j = n; j >= 0; j--)
            for (int k = 1; k <= most && (long long)k * c <= j; k++) dp[j] = max(dp[j], dp[j - k * c] + (long long)k * d);
    }
    return (int)dp[n];
}
