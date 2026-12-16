int solve(vector<int>& price) {
    int n = price.size();
    vector<int> dp(n + 1, 0);
    for (int len = 1; len <= n; len++) {
        for (int cap = len; cap <= n; cap++) dp[cap] = max(dp[cap], dp[cap - len] + price[len - 1]);
    }
    return dp[n];
}
