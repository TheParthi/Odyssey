bool solve(string s, int k) {
    int n = s.size();
    vector<int> dp(n, 0);
    for (int i = n - 2; i >= 0; i--) {
        int diag = 0;
        for (int j = i + 1; j < n; j++) {
            int keep = dp[j];
            if (s[i] == s[j]) dp[j] = diag; else dp[j] = 1 + min(dp[j], dp[j - 1]);
            diag = keep;
        }
    }
    return dp[n - 1] <= k;
}
