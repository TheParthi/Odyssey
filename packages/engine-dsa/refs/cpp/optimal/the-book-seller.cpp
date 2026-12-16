int solve(int x, vector<int>& prices, vector<int>& pages) {
    vector<int> dp(x + 1, 0);
    for (size_t i = 0; i < prices.size(); i++)
        for (int b = x; b >= prices[i]; b--)
            dp[b] = max(dp[b], dp[b - prices[i]] + pages[i]);
    return dp[x];
}
