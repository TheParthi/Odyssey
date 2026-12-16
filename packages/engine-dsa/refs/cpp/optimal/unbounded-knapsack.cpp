int solve(vector<int>& wt, vector<int>& val, int W) {
    vector<int> dp(W + 1, 0);
    for (size_t i = 0; i < wt.size(); i++) {
        for (int cap = wt[i]; cap <= W; cap++) dp[cap] = max(dp[cap], dp[cap - wt[i]] + val[i]);
    }
    return dp[W];
}
