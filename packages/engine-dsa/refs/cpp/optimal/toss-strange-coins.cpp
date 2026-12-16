double solve(vector<double>& prob, int target) {
    vector<double> dp(target + 1, 0.0);
    dp[0] = 1;
    for (int i = 0; i < (int)prob.size(); i++) {
        for (int j = min(i + 1, target); j >= 1; j--) dp[j] = dp[j] * (1 - prob[i]) + dp[j - 1] * prob[i];
        dp[0] = dp[0] * (1 - prob[i]);
    }
    return dp[target];
}
