int solve(vector<int>& present, vector<int>& future, int budget) {
    vector<int> dp(budget + 1, 0);
    for (size_t i = 0; i < present.size(); i++) {
        int gain = future[i] - present[i];
        if (gain <= 0) continue;
        for (int j = budget; j >= present[i]; j--) dp[j] = max(dp[j], dp[j - present[i]] + gain);
    }
    return dp[budget];
}
