int solve(vector<int>& a) {
    int n = a.size();
    vector<int> dp(n + 1, 0);
    for (int i = n - 1; i >= 0; i--) {
        dp[i] = dp[i + 1] + 1;
        long long end = (long long)i + a[i] + 1;
        if (end <= n) dp[i] = min(dp[i], dp[end]);
    }
    return dp[0];
}
